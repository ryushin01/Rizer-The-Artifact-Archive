// @vitest-environment node
import { PUBLIC_RATE_LIMIT, RATE_LIMIT_MESSAGE } from "@rizer/domain/rate-limit";
import { SEED_ARTIFACTS } from "@rizer/domain/seed";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getDb } from "@/db/server";
import { createTestDb } from "@/db/testing";
import { createArtifactRepository } from "@/server/artifacts/repository";

import { detailHandler, listHandler, optionsHandler } from "./public-artifacts";

vi.mock("server-only", () => ({}));
vi.mock("@/db/server", () => ({ getDb: vi.fn() }));
// 테스트에는 요청 범위가 없으므로 "요청마다 읽기" 표시(connection)만 바꾼다.
vi.mock(import("next/server"), async (importOriginal) => ({ ...(await importOriginal()), connection: async () => {} }));

/** 요청 제한은 IP마다 세므로 테스트마다 다른 IP를 쓴다. */
let ipCounter = 0;
let ip: string;

const request = (path: string, headers: Record<string, string> = {}) =>
  new NextRequest(`http://admin.test${path}`, { headers: { "x-forwarded-for": ip, ...headers } });

const detail = (slug: string, query = "", headers: Record<string, string> = {}) =>
  detailHandler(request(`/api/public/artifacts/${slug}${query}`, headers), { params: Promise.resolve({ slug }) });

/** 테스트마다 새 메모리 DB를 연다. 마이그레이션이 느려 훅(10초)이 아니라 테스트 본문(30초)에서 연다. */
async function openTestDb() {
  const db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db);
  return db;
}

beforeEach(() => {
  ipCounter += 1;
  ip = `203.0.113.${ipCounter}`;
  vi.stubEnv("REVALIDATE_SECRET", "s3cret");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("공개 목록 API", () => {
  it("공개 유물 목록을 캐시하지 않는 응답으로 준다", async () => {
    await openTestDb();
    const response = await listHandler(request("/api/public/artifacts?limit=5"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body.total).toBe(SEED_ARTIFACTS.length);
    expect(body.items).toHaveLength(5);
  });

  it("시대 조건(era)으로 처음 기록된 해가 그 시대 안인 유물만 준다", async () => {
    await openTestDb();
    const body = await (await listHandler(request("/api/public/artifacts?era=medieval"))).json();
    const expected = SEED_ARTIFACTS.filter((a) => a.recordYear >= 1001 && a.recordYear <= 1500).length;
    expect(body.total).toBe(expected);
    expect(body.items.every((a: { recordYear: number }) => a.recordYear >= 1001 && a.recordYear <= 1500)).toBe(true);
  });

  it("비공개로 바꾼 유물은 목록에서 빠진다", async () => {
    await openTestDb();
    const repo = createArtifactRepository(await getDb());
    const excalibur = await repo.getBySlug("excalibur");
    await repo.setStatus(excalibur!.id, "draft");
    const body = await (await listHandler(request("/api/public/artifacts"))).json();
    expect(body.total).toBe(SEED_ARTIFACTS.length - 1);
    expect(body.items.map((item: { slug: string }) => item.slug)).not.toContain("excalibur");
  });

  it("한 IP가 분당 한도를 넘기면 429와 다시 시도할 시간을 알린다", async () => {
    await openTestDb();
    for (let i = 0; i < PUBLIC_RATE_LIMIT.limit; i += 1) {
      expect(optionsHandler().status).toBe(204);
      const ok = await detail("no-such-artifact");
      expect(ok.status).toBe(404);
    }
    const limited = await listHandler(request("/api/public/artifacts"));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("cache-control")).toBe("no-store");
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(await limited.json()).toEqual({ message: RATE_LIMIT_MESSAGE });
    expect((await detail("excalibur")).status).toBe(429);

    // 공개 사이트의 서버는 한도를 받지 않는다.
    const trusted = await listHandler(request("/api/public/artifacts", { authorization: "Bearer s3cret" }));
    expect(trusted.status).toBe(200);
  });
});

describe("공개 상세 API", () => {
  it("공개 유물을 주석·관련 유물과 함께 준다", async () => {
    await openTestDb();
    const response = await detail("excalibur");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body.artifact.slug).toBe("excalibur");
    expect(Array.isArray(body.annotations)).toBe(true);
    expect(Array.isArray(body.related)).toBe(true);
  });

  it("영어를 고르면 영어 이름으로 준다", async () => {
    await openTestDb();
    const korean = await (await detail("excalibur")).json();
    const english = await (await detail("excalibur", "?locale=en")).json();
    expect(english.artifact.slug).toBe("excalibur");
    expect(english.artifact.title).not.toBe(korean.artifact.title);
  });

  it("없는 유물은 404와 안내를 준다", async () => {
    await openTestDb();
    const response = await detail("no-such-artifact");
    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ message: "유물을 찾을 수 없습니다." });
  });

  it("비공개 유물은 공개 사이트 서버의 미리보기 요청에만 보여 준다", async () => {
    await openTestDb();
    const repo = createArtifactRepository(await getDb());
    const excalibur = await repo.getBySlug("excalibur");
    await repo.setStatus(excalibur!.id, "draft");

    expect((await detail("excalibur")).status).toBe(404);
    expect((await detail("excalibur", "?preview=1")).status).toBe(404);
    expect((await detail("excalibur", "?preview=1", { authorization: "Bearer wrong" })).status).toBe(404);
    expect((await detail("excalibur", "", { authorization: "Bearer s3cret" })).status).toBe(404);

    const preview = await detail("excalibur", "?preview=1", { authorization: "Bearer s3cret" });
    expect(preview.status).toBe(200);
    expect((await preview.json()).artifact.status).toBe("draft");
  });
});

describe("사전 요청(CORS)", () => {
  it("본문 없이 204로 답한다", async () => {
    await openTestDb();
    const response = optionsHandler();
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });
});
