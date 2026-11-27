import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { retried, selectArchive } from "@/features/filter-archive";

import { makeStore } from "./make-store";

// 동작 줄이기 사가가 운영체제 설정을 읽는다(jsdom에는 matchMedia가 없다).
beforeEach(() => {
  vi.stubGlobal("matchMedia", (media: string) => ({ media, matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => vi.unstubAllGlobals());

describe("makeStore", () => {
  it("아카이브 사가가 앱 스토어의 RTK Query로 검색 API를 불러 목록을 채운다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [], total: 7 })));
    vi.stubGlobal("fetch", fetchMock);
    const store = makeStore();
    store.dispatch(retried());
    await vi.waitFor(() => expect(selectArchive(store.getState())).toMatchObject({ status: "idle", total: 7 }));
    const [request] = fetchMock.mock.calls[0]!;
    expect(request instanceof Request && new URL(request.url).pathname).toBe("/api/search");
  });

  it("검색 API가 실패하면 목록을 오류로 둔다(다시 시도 버튼)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 503 })));
    const store = makeStore();
    store.dispatch(retried());
    await vi.waitFor(() => expect(selectArchive(store.getState()).status).toBe("error"));
  });
});
