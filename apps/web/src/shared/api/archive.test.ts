import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchArtifact, fetchArtifacts, listUrl, makeArchiveStore, requestArtifacts, toSearchParams } from "./archive";

afterEach(() => vi.unstubAllGlobals());

describe("toSearchParams", () => {
  it("기본값과 빈 값은 빼고 쿼리를 만든다", () => {
    expect(toSearchParams({ q: "검", gallery: "norse", sort: "featured" }).toString()).toBe("q=%EA%B2%80&gallery=norse");
    expect(toSearchParams({ sort: "oldest" }).toString()).toBe("sort=oldest");
  });
});

describe("listUrl", () => {
  it("브라우저는 공개 사이트의 검색 API(캐시를 거침)를, 서버는 관리 화면의 공개 API를 부른다", () => {
    expect(listUrl({ kind: "weapon", limit: 24, locale: "en" }, true)).toBe("/api/search?kind=weapon&limit=24&locale=en");
    expect(listUrl({ kind: "weapon" }, false)).toMatch(/^https?:\/\/[^/]+\/api\/public\/artifacts\?kind=weapon$/);
  });
});

/** RTK Query(fetchBaseQuery)는 fetch에 Request를 넘긴다. */
function sentRequest(fetchMock: ReturnType<typeof vi.fn>): Request {
  const [input] = fetchMock.mock.calls[0]!;
  if (!(input instanceof Request)) throw new Error("Request로 부르지 않았습니다");
  return input;
}

describe("archive api", () => {
  it("브라우저에서 목록을 부른다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [], total: 0 })));
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchArtifacts({ kind: "weapon" })).resolves.toEqual({ items: [], total: 0 });
    const url = new URL(sentRequest(fetchMock).url);
    expect(`${url.pathname}${url.search}`).toBe("/api/search?kind=weapon");
  });

  it("앱 스토어의 dispatch로도 목록을 부른다(아카이브 사가)", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [], total: 3 })));
    vi.stubGlobal("fetch", fetchMock);
    const store = makeArchiveStore();
    await expect(requestArtifacts(store.dispatch, { gallery: "norse", limit: 24 })).resolves.toEqual({ items: [], total: 3 });
    expect(new URL(sentRequest(fetchMock).url).search).toBe("?gallery=norse&limit=24");
  });

  it("받은 헤더를 지키며 JSON을 달라고 하고, 늘 원본을 읽는다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    await fetchArtifact("excalibur", { headers: { authorization: "Bearer x" } }, "en", { preview: true });
    const request = sentRequest(fetchMock);
    expect(request.url).toMatch(/\/api\/public\/artifacts\/excalibur\?locale=en&preview=1$/);
    expect(request.headers.get("authorization")).toBe("Bearer x");
    expect(request.headers.get("accept")).toBe("application/json");
    expect(request.cache).toBe("no-store");
  });

  it("없는 유물은 null, 다른 오류는 던진다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>없음</html>", { status: 404 })));
    await expect(fetchArtifact("nope")).resolves.toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>오류</html>", { status: 500 })));
    await expect(fetchArtifact("x")).rejects.toThrow("아카이브 응답 500");
  });

  it("관리 화면에 닿지 못하거나 시간이 지나면 던진다(호출하는 쪽이 사본으로 넘어간다)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(fetchArtifacts({})).rejects.toThrow("아카이브 요청 실패(FETCH_ERROR)");
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (request: Request) =>
          new Promise<Response>((_, reject) => request.signal.addEventListener("abort", () => reject(request.signal.reason))),
      ),
    );
    await expect(fetchArtifact("slow", { timeout: 20 })).rejects.toThrow("아카이브 요청 실패(TIMEOUT_ERROR)");
  });
});
