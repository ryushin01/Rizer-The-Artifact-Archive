// @vitest-environment node
import { PUBLIC_RATE_LIMIT } from "@rizer/domain/rate-limit";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const getArtifacts = vi.fn();
vi.mock("@/shared/api/index.server", () => ({ getArtifacts: (...args: unknown[]) => getArtifacts(...args) }));

const { searchHandler } = await import("./search");

const search = (query: string, ip = "203.0.113.1") =>
  searchHandler(new NextRequest(`http://localhost:3001/api/search?${query}`, { headers: { "x-forwarded-for": ip } }));

describe("브라우저 검색 API", () => {
  beforeEach(() => {
    getArtifacts.mockReset();
    getArtifacts.mockResolvedValue({ items: [], total: 0 });
  });

  it("주소의 조건을 검증해 공개 사이트 캐시로 찾고, CDN에는 두지 않는다", async () => {
    const response = await search("q=%ED%86%A0%EB%A5%B4&gallery=norse&limit=24", "203.0.113.2");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-archive-snapshot")).toBeNull();
    expect(getArtifacts).toHaveBeenCalledWith(expect.objectContaining({ q: "토르", gallery: "norse", limit: 24 }));
  });

  it("관리 화면에 닿지 못해 사본에서 찾았으면 x-archive-snapshot으로 알리고 본문에는 offline을 넣지 않는다", async () => {
    getArtifacts.mockResolvedValue({ items: [], total: 0, offline: true });
    const response = await search("q=gram", "203.0.113.3");
    expect(response.headers.get("x-archive-snapshot")).toBe("1");
    expect(await response.json()).toEqual({ items: [], total: 0 });
  });

  it("같은 IP가 분당 한도를 넘으면 429와 다시 시도할 시간을 돌려주고 캐시까지 가지 않는다", async () => {
    const ip = "203.0.113.4";
    for (let i = 0; i < PUBLIC_RATE_LIMIT.limit; i += 1) expect((await search("q=a", ip)).status).toBe(200);
    getArtifacts.mockClear();
    const limited = await search("q=a", ip);
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(getArtifacts).not.toHaveBeenCalled();
    // 다른 IP는 그대로 받는다.
    expect((await search("q=a", "203.0.113.5")).status).toBe(200);
  });
});
