// @vitest-environment node
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { LocalStorage, type Storage } from "@rizer/storage";
import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getDb } from "@/db/server";
import { createTestDb } from "@/db/testing";
import type { StoredImage } from "@/entities/artifact";
import { READ_ONLY_MESSAGE } from "@/entities/user";
import { createArtifactRepository } from "@/server/artifacts/repository";
import { getEditor } from "@/server/auth/guard";
import { MAX_UPLOAD_BYTES, tileAndUpload, UnreadableImageError } from "@/server/images/process";
import { notifyWeb } from "@/server/revalidate";
import { getStorage } from "@/server/storage";
import { WEB_STALE_NOTICE } from "@/shared/lib/form";

import { processUploadAction, requestUploadAction } from "./upload-actions";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/db/server", () => ({ getDb: vi.fn() }));
vi.mock("@/server/auth/guard", () => ({ getEditor: vi.fn() }));
vi.mock("@/server/revalidate", () => ({ notifyWeb: vi.fn() }));
vi.mock("@/server/storage", () => ({ getStorage: vi.fn() }));
// 타일 자르기(sharp)는 process.test.ts가 확인한다. 여기서는 자른 결과만 정해 둔다.
vi.mock(import("@/server/images/process"), async (importOriginal) => ({ ...(await importOriginal()), tileAndUpload: vi.fn() }));

const curator = { id: "usr_curator", email: "curator@example.com", name: "큐레이터", role: "curator" } as const;
const ID = "art_excalibur";
const KEY = `artifacts/${ID}/original.jpg`;

const tiled: StoredImage = {
  dziKey: `artifacts/${ID}/v2/image.dzi`,
  previewKey: `artifacts/${ID}/v2/preview.webp`,
  originalKey: KEY,
  width: 4000,
  height: 3000,
  lqip: "data:image/webp;base64,AAAA",
  dominantColor: "#112233",
  tileCount: 2048,
  version: "2",
};

let root: string;
let local: LocalStorage;

/** 서명된 주소로 올리는 운영 스토리지(R2). 나머지는 로컬 스토리지에 맡긴다. */
const remote = (): Storage => ({
  driver: "s3",
  put: (key, body, contentType) => local.put(key, body, contentType),
  putFiles: (...args) => local.putFiles(...args),
  size: (key) => local.size(key),
  get: (key) => local.get(key),
  removePrefix: (prefix) => local.removePrefix(prefix),
  publicUrl: (key) => `https://tiles.example/${key}`,
  presignUpload: async (key, contentType) => `https://r2.example/${key}?type=${encodeURIComponent(contentType)}&sig=abc`,
});

const savedImage = async () => (await createArtifactRepository(await getDb()).get(ID))?.image;

/** 테스트마다 새 메모리 DB를 연다. 마이그레이션이 느려 훅(10초)이 아니라 테스트 본문(30초)에서 연다. */
async function openTestDb() {
  const db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db);
  return db;
}

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "rizer-upload-actions-test-"));
  local = new LocalStorage(root, "http://admin.test/files");
  vi.mocked(getStorage).mockReturnValue(local);
  vi.mocked(getEditor).mockReset();
  vi.mocked(getEditor).mockResolvedValue(curator);
  vi.mocked(tileAndUpload).mockReset();
  vi.mocked(tileAndUpload).mockResolvedValue(tiled);
  vi.mocked(notifyWeb).mockReset();
  vi.mocked(notifyWeb).mockResolvedValue(true);
  vi.mocked(revalidatePath).mockReset();
});
afterEach(async () => {
  vi.restoreAllMocks();
  await rm(root, { recursive: true, force: true });
});

describe("requestUploadAction", () => {
  it("운영 스토리지에서는 브라우저가 직접 올릴 서명된 주소를 준다", async () => {
    await openTestDb();
    vi.mocked(getStorage).mockReturnValue(remote());
    expect(await requestUploadAction(ID, "image/jpeg", 1000)).toEqual({
      ok: true,
      mode: "presigned",
      url: `https://r2.example/${KEY}?type=image%2Fjpeg&sig=abc`,
      key: KEY,
    });
  });

  it("로컬 스토리지에서는 관리 화면의 업로드 주소로 보낸다", async () => {
    await openTestDb();
    expect(await requestUploadAction(ID, "image/png", 1000)).toEqual({ ok: true, mode: "direct", url: `/api/artifacts/${ID}/image` });
  });

  it("게스트는 올릴 수 없다", async () => {
    await openTestDb();
    vi.mocked(getEditor).mockResolvedValue(null);
    expect(await requestUploadAction(ID, "image/jpeg", 1000)).toEqual({ ok: false, message: READ_ONLY_MESSAGE });
  });

  it("이미지가 아닌 형식은 거절한다", async () => {
    await openTestDb();
    const result = await requestUploadAction(ID, "application/pdf", 1000);
    expect(result.ok).toBe(false);
    expect(result).toMatchObject({ message: expect.stringContaining("JPG, PNG, WebP, TIFF") });
  });

  it("한도보다 큰 원본은 명령으로 잘라 올리라고 안내한다", async () => {
    await openTestDb();
    const result = await requestUploadAction(ID, "image/tiff", MAX_UPLOAD_BYTES + 1);
    expect(result).toEqual({ ok: false, message: "80MB보다 큰 원본은 pnpm tiles 명령으로 잘라 올려 주세요." });
  });

  it("없는 유물에는 올릴 수 없다", async () => {
    await openTestDb();
    expect(await requestUploadAction("art_missing", "image/jpeg", 1000)).toEqual({ ok: false, message: "유물을 찾을 수 없습니다." });
  });
});

describe("processUploadAction", () => {
  it("올린 원본을 타일로 잘라 유물에 붙이고 공개 사이트에 알린다", async () => {
    await openTestDb();
    await local.put(KEY, Buffer.from("jpeg-bytes"));
    expect(await processUploadAction(ID, KEY)).toEqual({ ok: true, message: "타일 2,048개를 만들었습니다." });
    expect(await savedImage()).toEqual(tiled);
    expect(notifyWeb).toHaveBeenCalledWith(["excalibur"]);
    expect(revalidatePath).toHaveBeenCalledWith(`/artifacts/${ID}`);
  });

  it("공개 사이트에 알리지 못하면 성공 안내에 아직 반영되지 않았다고 덧붙인다", async () => {
    await openTestDb();
    await local.put(KEY, Buffer.from("jpeg-bytes"));
    vi.mocked(notifyWeb).mockResolvedValue(false);
    expect(await processUploadAction(ID, KEY)).toEqual({ ok: true, message: `타일 2,048개를 만들었습니다. ${WEB_STALE_NOTICE}` });
  });

  it("신청한 크기와 달리 실제로 올라온 원본이 한도보다 크면 자르지 않는다", async () => {
    await openTestDb();
    // 서명된 주소로는 신청한 크기와 다른 파일을 올릴 수 있으므로, 받아 온 실제 크기를 다시 봅니다.
    await local.put(KEY, Buffer.alloc(MAX_UPLOAD_BYTES + 1));
    const before = await savedImage();
    const get = vi.spyOn(local, "get");
    expect(await processUploadAction(ID, KEY)).toEqual({ ok: false, message: "80MB보다 큰 원본은 pnpm tiles 명령으로 잘라 올려 주세요." });
    // 큰 원본은 메모리로 받기 전에 거절합니다.
    expect(get).not.toHaveBeenCalled();
    expect(tileAndUpload).not.toHaveBeenCalled();
    expect(await savedImage()).toEqual(before);
    expect(notifyWeb).not.toHaveBeenCalled();
  });

  it("게스트는 처리할 수 없다", async () => {
    await openTestDb();
    vi.mocked(getEditor).mockResolvedValue(null);
    expect(await processUploadAction(ID, KEY)).toEqual({ ok: false, message: READ_ONLY_MESSAGE });
    expect(tileAndUpload).not.toHaveBeenCalled();
  });

  it("없는 유물은 안내한다", async () => {
    await openTestDb();
    expect(await processUploadAction("art_missing", "artifacts/art_missing/original.jpg")).toEqual({
      ok: false,
      message: "유물을 찾을 수 없습니다.",
    });
  });

  it("다른 유물의 원본 키는 받지 않는다", async () => {
    await openTestDb();
    await local.put("artifacts/art_mjolnir/original.jpg", Buffer.from("other"));
    expect(await processUploadAction(ID, "artifacts/art_mjolnir/original.jpg")).toEqual({ ok: false, message: "잘못된 업로드입니다." });
    expect(tileAndUpload).not.toHaveBeenCalled();
  });

  it("올린 원본이 스토리지에 없으면 다시 올리라고 한다", async () => {
    await openTestDb();
    expect(await processUploadAction(ID, KEY)).toEqual({ ok: false, message: "올린 원본을 찾지 못했습니다. 다시 올려 주세요." });
  });

  it("손상된 이미지는 이미지 안내를 돌려주고 유물을 바꾸지 않는다", async () => {
    await openTestDb();
    vi.spyOn(console, "error").mockImplementation(() => {});
    await local.put(KEY, Buffer.from("broken"));
    const before = await savedImage();
    vi.mocked(tileAndUpload).mockRejectedValue(new UnreadableImageError(new Error("bad header")));
    const result = await processUploadAction(ID, KEY);
    expect(result.ok).toBe(false);
    expect(result.message).toContain("이미지를 읽지 못했습니다");
    expect(await savedImage()).toEqual(before);
    expect(notifyWeb).not.toHaveBeenCalled();
  });

  it("스토리지 오류는 이미지를 탓하지 않고 그대로 던진다", async () => {
    await openTestDb();
    await local.put(KEY, Buffer.from("jpeg-bytes"));
    const failure = new Error("R2 unavailable");
    vi.mocked(tileAndUpload).mockRejectedValue(failure);
    await expect(processUploadAction(ID, KEY)).rejects.toBe(failure);
    expect(notifyWeb).not.toHaveBeenCalled();
  });
});
