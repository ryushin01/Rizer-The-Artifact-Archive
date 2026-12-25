// @vitest-environment node
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { LocalStorage } from "@rizer/storage";
import { revalidatePath } from "next/cache";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getDb } from "@/db/server";
import { createTestDb } from "@/db/testing";
import type { StoredImage } from "@/entities/artifact";
import { READ_ONLY_MESSAGE } from "@/entities/user";
import { createArtifactRepository } from "@/server/artifacts/repository";
import { getEditor } from "@/server/auth/guard";
import { tileAndUpload, UnreadableImageError } from "@/server/images/process";
import { notifyWeb } from "@/server/revalidate";
import { getStorage } from "@/server/storage";

import { uploadImageHandler } from "./upload-image";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/db/server", () => ({ getDb: vi.fn() }));
vi.mock("@/server/auth/guard", () => ({ getEditor: vi.fn() }));
vi.mock("@/server/revalidate", () => ({ notifyWeb: vi.fn() }));
vi.mock("@/server/storage", () => ({ getStorage: vi.fn() }));
// 타일 자르기(sharp)는 process.test.ts가 확인한다. 여기서는 자른 결과만 정해 둔다.
// 크기 한도도 줄여 80MB짜리 파일을 만들지 않고 한도를 넘긴다.
vi.mock(import("@/server/images/process"), async (importOriginal) => ({
  ...(await importOriginal()),
  MAX_UPLOAD_BYTES: 1024,
  tileAndUpload: vi.fn(),
}));

const curator = { id: "usr_curator", email: "curator@example.com", name: "큐레이터", role: "curator" } as const;

const tiled: StoredImage = {
  dziKey: "artifacts/art_excalibur/v1/image.dzi",
  previewKey: "artifacts/art_excalibur/v1/preview.webp",
  thumbKey: "artifacts/art_excalibur/v1/thumb.webp",
  originalKey: "artifacts/art_excalibur/original.png",
  width: 4000,
  height: 3000,
  lqip: "data:image/webp;base64,AAAA",
  dominantColor: "#112233",
  tileCount: 1234,
  version: "1",
};

let root: string;
let local: LocalStorage;

function upload(id: string, file?: File | string) {
  const form = new FormData();
  if (file !== undefined) form.set("file", file);
  return uploadImageHandler(new NextRequest(`http://admin.test/api/artifacts/${id}/image`, { method: "POST", body: form }), {
    params: Promise.resolve({ id }),
  });
}

const png = (size = 16) => new File([new Uint8Array(size)], "sword.png", { type: "image/png" });

/** 테스트마다 새 메모리 DB를 연다. 마이그레이션이 느려 훅(10초)이 아니라 테스트 본문(30초)에서 연다. */
async function openTestDb() {
  const db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db);
  return db;
}

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "rizer-upload-test-"));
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

describe("uploadImageHandler", () => {
  it("원본을 저장하고 타일로 잘라 유물에 붙인 뒤 공개 사이트에 알린다", async () => {
    await openTestDb();
    const response = await upload("art_excalibur", png());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ message: "타일 1,234개를 만들었습니다." });
    expect((await local.get("artifacts/art_excalibur/original.png"))?.length).toBe(16);
    const saved = await createArtifactRepository(await getDb()).get("art_excalibur");
    expect(saved?.image).toEqual(tiled);
    expect(notifyWeb).toHaveBeenCalledWith(["excalibur"]);
    expect(revalidatePath).toHaveBeenCalledWith("/artifacts/art_excalibur");
  });

  it("게스트는 업로드가 거절된다", async () => {
    await openTestDb();
    vi.mocked(getEditor).mockResolvedValue(null);
    const response = await upload("art_excalibur", png());
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ message: READ_ONLY_MESSAGE });
    expect(await local.get("artifacts/art_excalibur/original.png")).toBeNull();
  });

  it("없는 유물에는 올릴 수 없다", async () => {
    await openTestDb();
    const response = await upload("art_missing", png());
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: "유물을 찾을 수 없습니다." });
  });

  it("파일이 없으면 400", async () => {
    await openTestDb();
    expect((await upload("art_excalibur")).status).toBe(400);
    const text = await upload("art_excalibur", "not-a-file");
    expect(text.status).toBe(400);
    expect(await text.json()).toEqual({ message: "파일이 없습니다." });
  });

  it("이미지가 아닌 파일은 415로 거절한다", async () => {
    await openTestDb();
    const response = await upload("art_excalibur", new File(["hello"], "note.txt", { type: "text/plain" }));
    expect(response.status).toBe(415);
    expect((await response.json()).message).toContain("JPG, PNG, WebP, TIFF");
  });

  it("한도보다 큰 파일은 413으로 거절한다", async () => {
    await openTestDb();
    const response = await upload("art_excalibur", png(2048));
    expect(response.status).toBe(413);
    expect(tileAndUpload).not.toHaveBeenCalled();
  });

  it("손상된 이미지는 422와 이미지 안내를 준다", async () => {
    await openTestDb();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(tileAndUpload).mockRejectedValue(new UnreadableImageError(new Error("bad header")));
    const response = await upload("art_excalibur", png());
    expect(response.status).toBe(422);
    expect((await response.json()).message).toContain("이미지를 읽지 못했습니다");
    expect(notifyWeb).not.toHaveBeenCalled();
  });

  it("저장소 오류는 이미지를 탓하지 않고 500으로 다시 시도하라고 한다", async () => {
    await openTestDb();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(tileAndUpload).mockRejectedValue(new Error("R2 unavailable"));
    const response = await upload("art_excalibur", png());
    expect(response.status).toBe(500);
    expect((await response.json()).message).toBe("업로드한 이미지를 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    const saved = await createArtifactRepository(await getDb()).get("art_excalibur");
    expect(saved?.image).not.toEqual(tiled);
  });
});
