// @vitest-environment node
import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getDb } from "@/db/server";
import { createTestDb } from "@/db/testing";
import { READ_ONLY_MESSAGE } from "@/entities/user";
import { createArtifactRepository } from "@/server/artifacts/repository";
import { getEditor } from "@/server/auth/guard";
import { notifyWeb } from "@/server/revalidate";
import { CONFLICT_MESSAGE, MISSING_VERSION_MESSAGE } from "@/shared/lib/form";

import { saveAnnotationsAction } from "./actions";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/db/server", () => ({ getDb: vi.fn() }));
vi.mock("@/server/auth/guard", () => ({ getEditor: vi.fn() }));
vi.mock("@/server/revalidate", () => ({ notifyWeb: vi.fn() }));

const curator = { id: "usr_curator", email: "curator@example.com", name: "큐레이터", role: "curator" } as const;
const ID = "art_excalibur";

const note = (title: string, region = { x: 10, y: 10, w: 20, h: 20 }) => ({ title, body: `${title} 설명`, order: 0, region });

async function currentVersion() {
  const row = await createArtifactRepository(await getDb()).get(ID);
  return row!.annotationsVersion;
}

const savedNotes = async () => createArtifactRepository(await getDb()).listAnnotations(ID);

/** 테스트마다 새 메모리 DB를 연다. 마이그레이션이 느려 훅(10초)이 아니라 테스트 본문(30초)에서 연다. */
async function openTestDb() {
  const db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db);
  return db;
}

beforeEach(() => {
  vi.mocked(getEditor).mockReset();
  vi.mocked(getEditor).mockResolvedValue(curator);
  vi.mocked(notifyWeb).mockReset();
  vi.mocked(notifyWeb).mockResolvedValue(true);
  vi.mocked(revalidatePath).mockReset();
});

describe("saveAnnotationsAction", () => {
  it("편집기의 목록으로 바꾸고 새 버전을 돌려주며 공개 사이트에 알린다", async () => {
    await openTestDb();
    const version = await currentVersion();
    const result = await saveAnnotationsAction(ID, [note("칼날"), note("손잡이")], version);
    expect(result).toEqual({ ok: true, message: "주석 2개를 저장했습니다.", version: version + 1 });
    expect((await savedNotes()).map((a) => [a.title, a.order])).toEqual([
      ["칼날", 0],
      ["손잡이", 1],
    ]);
    expect(notifyWeb).toHaveBeenCalledWith(["excalibur"]);
    expect(revalidatePath).toHaveBeenCalledWith(`/artifacts/${ID}/annotations`);
  });

  it("이미지 밖으로 나간 영역은 이미지 안으로 자른다", async () => {
    await openTestDb();
    await saveAnnotationsAction(ID, [note("끝", { x: 90, y: 95, w: 30, h: 10 })], await currentVersion());
    const [saved] = await savedNotes();
    expect(saved).toMatchObject({ x: 90, y: 95, w: 10, h: 5 });
  });

  it("게스트는 저장이 거절된다", async () => {
    await openTestDb();
    vi.mocked(getEditor).mockResolvedValue(null);
    const before = await savedNotes();
    expect(await saveAnnotationsAction(ID, [], await currentVersion())).toEqual({ ok: false, message: READ_ONLY_MESSAGE });
    expect(await savedNotes()).toEqual(before);
  });

  it("버전이 없으면 잠금을 건너뛰지 않도록 저장하지 않는다", async () => {
    await openTestDb();
    const before = await savedNotes();
    expect(await saveAnnotationsAction(ID, [], Number.NaN)).toEqual({ ok: false, message: MISSING_VERSION_MESSAGE });
    expect(await saveAnnotationsAction(ID, [], -1)).toEqual({ ok: false, message: MISSING_VERSION_MESSAGE });
    expect(await savedNotes()).toEqual(before);
  });

  it("잘못된 주석은 몇 번째인지와 함께 알린다", async () => {
    await openTestDb();
    const version = await currentVersion();
    expect(await saveAnnotationsAction(ID, [note("좋음"), note("")], version)).toEqual({
      ok: false,
      message: "2번째 주석: 주석 제목을 입력하세요.",
    });
    const notList = await saveAnnotationsAction(ID, "not-a-list", version);
    expect(notList.ok).toBe(false);
    expect(notList.message).not.toContain("번째 주석");
  });

  it("없는 유물에는 저장하지 않는다", async () => {
    await openTestDb();
    expect(await saveAnnotationsAction("art_missing", [note("칼날")], 0)).toEqual({ ok: false, message: "유물을 찾을 수 없습니다." });
  });

  it("편집기를 연 뒤 다른 곳에서 먼저 저장했으면 덮어쓰지 않는다", async () => {
    await openTestDb();
    const opened = await currentVersion();
    await saveAnnotationsAction(ID, [note("먼저 저장")], opened);
    vi.mocked(notifyWeb).mockClear();
    expect(await saveAnnotationsAction(ID, [note("늦은 저장")], opened)).toEqual({ ok: false, message: CONFLICT_MESSAGE });
    expect((await savedNotes()).map((a) => a.title)).toEqual(["먼저 저장"]);
    expect(notifyWeb).not.toHaveBeenCalled();
  });
});
