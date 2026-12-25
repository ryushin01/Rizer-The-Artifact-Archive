// @vitest-environment node
// 일괄 공개 서버 액션 테스트. 메모리 DB(시드)를 열어 실제 저장소로 상태가 바뀌는지 봅니다.
import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getDb } from "@/db/server";
import { createTestDb } from "@/db/testing";
import type { StoredImage } from "@/entities/artifact";
import { READ_ONLY_MESSAGE } from "@/entities/user";
import { createArtifactRepository } from "@/server/artifacts/repository";
import { getEditor } from "@/server/auth/guard";
import { notifyWeb } from "@/server/revalidate";

import { setStatusesAction } from "./actions";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/db/server", () => ({ getDb: vi.fn() }));
vi.mock("@/server/auth/guard", () => ({ getEditor: vi.fn() }));
vi.mock("@/server/revalidate", () => ({ notifyWeb: vi.fn() }));

const curator = { id: "usr_curator", email: "curator@example.com", name: "큐레이터", role: "curator" } as const;
const A = "art_excalibur";
const B = "art_holy_grail";

const image = (id: string): StoredImage => ({
  dziKey: `artifacts/${id}/v1/image.dzi`,
  previewKey: `artifacts/${id}/v1/preview.webp`,
  originalKey: `artifacts/${id}/original.jpg`,
  width: 4000,
  height: 3000,
  lqip: "data:image/webp;base64,AAAA",
  dominantColor: "#112233",
  tileCount: 300,
  version: "1",
});

/** 일괄 폼이 보내는 모양: 고른 id들과 누른 버튼의 status */
function form(ids: string[], status: string) {
  const fd = new FormData();
  for (const id of ids) fd.append("ids", id);
  fd.set("status", status);
  return fd;
}

/** 테스트마다 새 메모리 DB를 엽니다. 마이그레이션이 느려 훅이 아니라 테스트 본문(30초)에서 엽니다. */
async function openRepo() {
  const db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db);
  return createArtifactRepository(db);
}

beforeEach(() => {
  vi.mocked(getEditor).mockReset();
  vi.mocked(getEditor).mockResolvedValue(curator);
  vi.mocked(notifyWeb).mockReset();
  vi.mocked(notifyWeb).mockResolvedValue(true);
  vi.mocked(revalidatePath).mockReset();
});

describe("setStatusesAction", () => {
  it("고른 유물을 모두 비공개로 바꾸고 바뀐 유물만 공개 사이트에 알린다", async () => {
    const repo = await openRepo();
    expect(await setStatusesAction(form([A, B, A], "draft"))).toEqual({ ok: true, message: "2점을 비공개로 바꿨습니다." });
    expect((await repo.get(A))?.status).toBe("draft");
    expect((await repo.get(B))?.status).toBe("draft");
    expect(notifyWeb).toHaveBeenCalledWith(["excalibur", "holy-grail"]);
    expect(revalidatePath).toHaveBeenCalledWith("/artifacts");
  });

  it("공개할 때 이미지가 없는 유물은 건너뛰고 그 수를 알린다", async () => {
    const repo = await openRepo();
    await repo.setImage(A, image(A));
    await repo.setStatus(A, "draft");
    await repo.setStatus(B, "draft");
    expect(await setStatusesAction(form([A, B], "published"))).toEqual({
      ok: true,
      message: "1점을 공개했습니다. 이미지가 없는 1점은 건너뛰었습니다.",
    });
    expect((await repo.get(A))?.status).toBe("published");
    expect((await repo.get(B))?.status).toBe("draft");
    expect(notifyWeb).toHaveBeenCalledWith(["excalibur"]);
  });

  it("이미 그 상태인 유물만 골랐으면 아무것도 바꾸지 않는다", async () => {
    await openRepo();
    expect(await setStatusesAction(form([A], "published"))).toEqual({ ok: false, message: "고른 유물이 이미 그 상태입니다." });
    expect(notifyWeb).not.toHaveBeenCalled();
  });

  it("공개하려는 유물이 모두 이미지가 없으면 그 까닭을 알린다", async () => {
    const repo = await openRepo();
    await repo.setStatus(B, "draft");
    expect(await setStatusesAction(form([B], "published"))).toEqual({ ok: false, message: "이미지가 없는 1점은 공개할 수 없습니다." });
  });

  it("고른 유물이 없거나 상태 값이 잘못되면 거절한다", async () => {
    await openRepo();
    expect(await setStatusesAction(form([], "draft"))).toEqual({ ok: false, message: "바꿀 유물을 먼저 고르세요." });
    expect(await setStatusesAction(form([A], "archived"))).toEqual({ ok: false, message: "바꿀 유물을 먼저 고르세요." });
  });

  it("게스트는 거절된다", async () => {
    vi.mocked(getEditor).mockResolvedValue(null);
    expect(await setStatusesAction(form([A], "draft"))).toEqual({ ok: false, message: READ_ONLY_MESSAGE });
  });
});
