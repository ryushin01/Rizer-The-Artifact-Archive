// @vitest-environment node
import { PREVIEW_TTL_MS, verifyPreview } from "@rizer/domain/preview";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getConsoleDb, getDb } from "@/db/server";
import { createTestDb } from "@/db/testing";
import { getCurrentUser } from "@/server/auth/current-user";

import { previewHandler } from "./preview";

vi.mock("server-only", () => ({}));
vi.mock("@/db/server", () => ({ getDb: vi.fn(), getConsoleDb: vi.fn() }));
// 테스트에는 요청 범위가 없으므로 "요청마다 읽기" 표시(connection)만 바꾼다.
vi.mock(import("next/server"), async (importOriginal) => ({ ...(await importOriginal()), connection: async () => {} }));
vi.mock("@/server/auth/current-user", () => ({ getCurrentUser: vi.fn() }));

const open = (id: string) =>
  previewHandler(new NextRequest(`http://admin.test/artifacts/${id}/preview`), { params: Promise.resolve({ id }) });

/** 테스트마다 새 메모리 DB를 연다. 마이그레이션이 느려 훅(10초)이 아니라 테스트 본문(30초)에서 연다. */
async function openTestDb() {
  const db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db);
  // 관리 화면 읽기(getForAdmin)는 운영 DB가 정상이면 같은 DB다.
  vi.mocked(getConsoleDb).mockResolvedValue(db);
  return db;
}

beforeEach(() => {
  vi.stubEnv("REVALIDATE_SECRET", "s3cret");
  vi.stubEnv("WEB_URL", "https://web.example/");
  vi.mocked(getCurrentUser).mockReset();
  vi.mocked(getCurrentUser).mockResolvedValue({ id: "usr_guest", email: "guest@example.com", name: "게스트", role: "guest" });
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("previewHandler", () => {
  it("로그인한 사용자를 10분짜리 서명과 함께 공개 사이트의 미리보기로 보낸다", async () => {
    await openTestDb();
    const before = Date.now();
    const response = await open("art_excalibur");
    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location") ?? "");
    expect(`${location.origin}${location.pathname}`).toBe("https://web.example/api/preview");
    expect(location.searchParams.get("slug")).toBe("excalibur");
    const exp = Number(location.searchParams.get("exp"));
    expect(exp).toBeGreaterThanOrEqual(before + PREVIEW_TTL_MS);
    expect(exp).toBeLessThanOrEqual(Date.now() + PREVIEW_TTL_MS);
    expect(await verifyPreview("s3cret", "excalibur", exp, location.searchParams.get("sig") ?? "")).toBe(true);
    expect(getCurrentUser).toHaveBeenCalled();
  });

  it("로그인하지 않았으면 로그인 확인의 이동 신호를 그대로 넘긴다", async () => {
    await openTestDb();
    const signal = Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/login;307;" });
    vi.mocked(getCurrentUser).mockRejectedValue(signal);
    await expect(open("art_excalibur")).rejects.toBe(signal);
  });

  it("없는 유물은 404 안내", async () => {
    await openTestDb();
    const response = await open("art_missing");
    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(await response.text()).toBe("유물을 찾을 수 없습니다.");
  });

  it("서명용 비밀값이 없으면 503으로 설정이 빠졌다고 알린다", async () => {
    await openTestDb();
    vi.stubEnv("REVALIDATE_SECRET", "");
    const response = await open("art_excalibur");
    expect(response.status).toBe(503);
    expect(await response.text()).toContain("REVALIDATE_SECRET");
  });
});
