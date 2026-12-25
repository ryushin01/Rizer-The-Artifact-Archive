// @vitest-environment node
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { SEED_ARTIFACTS } from "@rizer/domain/seed";
import { LocalStorage } from "@rizer/storage";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getDb } from "@/db/server";
import { createTestDb } from "@/db/testing";
import type { StoredImage } from "@/entities/artifact";
import { READ_ONLY_MESSAGE } from "@/entities/user";
import { createArtifactRepository } from "@/server/artifacts/repository";
import { getEditor } from "@/server/auth/guard";
import { notifyWeb } from "@/server/revalidate";
import { getStorage } from "@/server/storage";
import { CONFLICT_MESSAGE, type FormState, MISSING_VERSION_MESSAGE, WEB_STALE_NOTICE } from "@/shared/lib/form";

import { deleteArtifactAction, saveArtifactAction, setStatusAction } from "./actions";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// redirect는 Next.js처럼 던져서 그 뒤 코드가 돌지 않게 한다.
vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));
vi.mock("@/db/server", () => ({ getDb: vi.fn() }));
vi.mock("@/server/auth/guard", () => ({ getEditor: vi.fn() }));
vi.mock("@/server/revalidate", () => ({ notifyWeb: vi.fn() }));
vi.mock("@/server/storage", () => ({ getStorage: vi.fn() }));

const curator = { id: "usr_curator", email: "curator@example.com", name: "큐레이터", role: "curator" } as const;
const ID = "art_excalibur";
const idle: FormState = { status: "idle" };

const image: StoredImage = {
  dziKey: `artifacts/${ID}/v1/image.dzi`,
  previewKey: `artifacts/${ID}/v1/preview.webp`,
  originalKey: `artifacts/${ID}/original.jpg`,
  width: 4000,
  height: 3000,
  lqip: "data:image/webp;base64,AAAA",
  dominantColor: "#112233",
  tileCount: 300,
  version: "1",
};

/** 편집 폼이 보내는 모양(FormData)으로 시드 유물을 만든다. */
function toFormData(overrides: Record<string, string> = {}) {
  const { source, featured, recordYear, ...rest } = SEED_ARTIFACTS[0]!;
  const fields: Record<string, string> = {
    ...Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, String(v)])),
    recordYear: String(recordYear),
    ...(featured ? { featured: "on" } : {}),
    ...Object.fromEntries(Object.entries(source).map(([k, v]) => [`source_${k}`, String(v)])),
    ...overrides,
  };
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  return form;
}

const repo = async () => createArtifactRepository(await getDb());
const contentVersion = async () => String((await (await repo()).get(ID))!.contentVersion);

let root: string;
let local: LocalStorage;

/** 테스트마다 새 메모리 DB를 연다. 마이그레이션이 느려 훅(10초)이 아니라 테스트 본문(30초)에서 연다. */
async function openTestDb() {
  const db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db);
  return db;
}

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "rizer-actions-test-"));
  local = new LocalStorage(root, "http://admin.test/files");
  vi.mocked(getStorage).mockReturnValue(local);
  vi.mocked(getEditor).mockReset();
  vi.mocked(getEditor).mockResolvedValue(curator);
  vi.mocked(notifyWeb).mockReset();
  vi.mocked(notifyWeb).mockResolvedValue(true);
  vi.mocked(revalidatePath).mockReset();
  vi.mocked(redirect).mockClear();
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("saveArtifactAction: 고치기", () => {
  it("공개 사이트에 알리지 못하면 저장 안내에 아직 반영되지 않았다고 덧붙인다", async () => {
    await openTestDb();
    vi.mocked(notifyWeb).mockResolvedValue(false);
    const form = toFormData({ id: ID, expectedVersion: await contentVersion(), title: "새 이름의 검" });
    expect(await saveArtifactAction(idle, form)).toEqual({
      status: "success",
      message: `「새 이름의 검」을(를) 저장했습니다. ${WEB_STALE_NOTICE}`,
    });
  });

  it("고친 내용을 저장하고 안내한 뒤 공개 사이트에 알린다", async () => {
    await openTestDb();
    const form = toFormData({ id: ID, expectedVersion: await contentVersion(), title: "새 이름의 검" });
    const result = await saveArtifactAction(idle, form);
    expect(result).toEqual({ status: "success", message: "「새 이름의 검」을(를) 저장했습니다." });
    expect((await (await repo()).get(ID))?.title).toBe("새 이름의 검");
    expect(notifyWeb).toHaveBeenCalledWith(["excalibur"]);
    expect(revalidatePath).toHaveBeenCalledWith("/artifacts");
  });

  it("주소를 바꾸면 옛 주소와 새 주소를 모두 알린다", async () => {
    await openTestDb();
    const form = toFormData({ id: ID, expectedVersion: await contentVersion(), slug: "excalibur-renamed" });
    expect((await saveArtifactAction(idle, form)).status).toBe("success");
    expect(notifyWeb).toHaveBeenCalledWith(["excalibur", "excalibur-renamed"]);
  });

  it("게스트는 저장이 거절되고 입력값은 돌려받는다", async () => {
    await openTestDb();
    vi.mocked(getEditor).mockResolvedValue(null);
    const result = await saveArtifactAction(idle, toFormData({ id: ID, expectedVersion: "0", title: "게스트 수정" }));
    expect(result).toMatchObject({ status: "error", formError: READ_ONLY_MESSAGE, values: { title: "게스트 수정" } });
    expect((await (await repo()).get(ID))?.title).not.toBe("게스트 수정");
  });

  it("잘못된 값은 칸마다 오류를 알린다", async () => {
    await openTestDb();
    const result = await saveArtifactAction(idle, toFormData({ id: ID, expectedVersion: "0", slug: "Bad Slug", title: "" }));
    expect(result.status).toBe("error");
    if (result.status !== "error") return;
    expect(Object.keys(result.fieldErrors)).toEqual(expect.arrayContaining(["slug", "title"]));
  });

  it("다른 유물이 쓰는 주소로는 바꿀 수 없다", async () => {
    await openTestDb();
    const result = await saveArtifactAction(idle, toFormData({ id: ID, expectedVersion: await contentVersion(), slug: "mjolnir" }));
    expect(result).toMatchObject({ status: "error", fieldErrors: { slug: ["이미 쓰고 있는 주소입니다."] } });
  });

  it("저장 기준 버전이 없으면 저장하지 않는다", async () => {
    await openTestDb();
    const result = await saveArtifactAction(idle, toFormData({ id: ID, title: "버전 없음" }));
    expect(result).toMatchObject({ status: "error", formError: MISSING_VERSION_MESSAGE });
    expect((await (await repo()).get(ID))?.title).not.toBe("버전 없음");
  });

  it("이미 삭제된 유물이면 안내한다", async () => {
    await openTestDb();
    const result = await saveArtifactAction(idle, toFormData({ id: "art_missing", expectedVersion: "0", slug: "ghost-sword" }));
    expect(result).toMatchObject({ status: "error", formError: "유물을 찾을 수 없습니다. 이미 삭제됐을 수 있습니다." });
  });

  it("화면을 연 뒤 다른 곳에서 먼저 저장했으면 덮어쓰지 않는다", async () => {
    await openTestDb();
    const opened = await contentVersion();
    await saveArtifactAction(idle, toFormData({ id: ID, expectedVersion: opened, title: "먼저 저장" }));
    vi.mocked(notifyWeb).mockClear();
    const late = await saveArtifactAction(idle, toFormData({ id: ID, expectedVersion: opened, title: "늦은 저장" }));
    expect(late).toMatchObject({ status: "error", formError: CONFLICT_MESSAGE });
    expect((await (await repo()).get(ID))?.title).toBe("먼저 저장");
    expect(notifyWeb).not.toHaveBeenCalled();
  });
});

describe("saveArtifactAction: 새로 만들기", () => {
  it("새 유물을 만들고 그 편집 화면으로 옮긴다", async () => {
    await openTestDb();
    const form = toFormData({ slug: "new-sword", title: "새 검" });
    await expect(saveArtifactAction(idle, form)).rejects.toThrow("NEXT_REDIRECT");
    const created = await (await repo()).getBySlug("new-sword");
    expect(created?.title).toBe("새 검");
    expect(redirect).toHaveBeenCalledWith(`/artifacts/${created?.id}?created=1`);
    expect(notifyWeb).toHaveBeenCalledWith(["new-sword"]);
  });

  it("이미 쓰고 있는 주소로는 만들 수 없다", async () => {
    await openTestDb();
    const result = await saveArtifactAction(idle, toFormData());
    expect(result).toMatchObject({ status: "error", fieldErrors: { slug: ["이미 쓰고 있는 주소입니다."] } });
    expect(redirect).not.toHaveBeenCalled();
  });
});

describe("setStatusAction", () => {
  it("공개 사이트에 알리지 못하면 성공 안내에 아직 반영되지 않았다고 덧붙인다", async () => {
    await openTestDb();
    vi.mocked(notifyWeb).mockResolvedValue(false);
    expect(await setStatusAction(ID, "draft")).toEqual({ ok: true, message: `비공개로 바꿨습니다. ${WEB_STALE_NOTICE}` });
  });

  it("비공개로 바꾸고 공개 사이트에 알린다", async () => {
    await openTestDb();
    expect(await setStatusAction(ID, "draft")).toEqual({ ok: true, message: "비공개로 바꿨습니다." });
    expect((await (await repo()).get(ID))?.status).toBe("draft");
    expect(notifyWeb).toHaveBeenCalledWith(["excalibur"]);
    expect(revalidatePath).toHaveBeenCalledWith(`/artifacts/${ID}`);
  });

  it("이미지가 있는 유물은 다시 공개할 수 있다", async () => {
    await openTestDb();
    const r = await repo();
    await r.setImage(ID, image);
    await r.setStatus(ID, "draft");
    expect(await setStatusAction(ID, "published")).toEqual({ ok: true, message: "공개했습니다." });
    expect((await r.get(ID))?.status).toBe("published");
  });

  it("이미지가 없으면 공개할 수 없다", async () => {
    await openTestDb();
    const r = await repo();
    await r.setImage(ID, null);
    await r.setStatus(ID, "draft");
    expect(await setStatusAction(ID, "published")).toEqual({ ok: false, message: "이미지를 올린 뒤에 공개할 수 있습니다." });
    expect((await r.get(ID))?.status).toBe("draft");
  });

  it("게스트는 바꿀 수 없다", async () => {
    await openTestDb();
    vi.mocked(getEditor).mockResolvedValue(null);
    expect(await setStatusAction(ID, "draft")).toEqual({ ok: false, message: READ_ONLY_MESSAGE });
    expect((await (await repo()).get(ID))?.status).toBe("published");
  });

  it("없는 유물은 안내한다", async () => {
    await openTestDb();
    expect(await setStatusAction("art_missing", "draft")).toEqual({ ok: false, message: "유물을 찾을 수 없습니다." });
  });
});

describe("deleteArtifactAction", () => {
  it("유물과 스토리지의 원본·타일을 지우고 목록으로 옮긴다", async () => {
    await openTestDb();
    await local.put(`artifacts/${ID}/original.jpg`, Buffer.from("jpg"));
    await local.put(`artifacts/${ID}/v1/image.dzi`, Buffer.from("dzi"));
    await expect(deleteArtifactAction(ID)).rejects.toThrow("NEXT_REDIRECT");
    expect(await (await repo()).get(ID)).toBeNull();
    expect(await local.get(`artifacts/${ID}/original.jpg`)).toBeNull();
    expect(await local.get(`artifacts/${ID}/v1/image.dzi`)).toBeNull();
    expect(notifyWeb).toHaveBeenCalledWith(["excalibur"]);
    expect(redirect).toHaveBeenCalledWith("/artifacts?deleted=1");
  });

  it("게스트는 지울 수 없다", async () => {
    await openTestDb();
    vi.mocked(getEditor).mockResolvedValue(null);
    expect(await deleteArtifactAction(ID)).toEqual({ ok: false, message: READ_ONLY_MESSAGE });
    expect(await (await repo()).get(ID)).not.toBeNull();
  });

  it("없는 유물은 안내한다", async () => {
    await openTestDb();
    expect(await deleteArtifactAction("art_missing")).toEqual({ ok: false, message: "유물을 찾을 수 없습니다." });
    expect(redirect).not.toHaveBeenCalled();
  });
});
