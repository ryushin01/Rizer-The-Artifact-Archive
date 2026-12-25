import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { notifyWeb } from "./revalidate";

vi.mock("server-only", () => ({}));

beforeEach(() => {
  vi.stubEnv("WEB_REVALIDATE_URL", "https://web.example/api/revalidate");
  vi.stubEnv("REVALIDATE_SECRET", "s3cret");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("notifyWeb", () => {
  it("비밀값과 함께 바뀐 유물을 JSON으로 한 번 보낸다", async () => {
    const bodies: unknown[] = [];
    const fetchMock = vi.fn(async (request: Request) => {
      bodies.push(await request.json());
      return new Response(null, { status: 204 });
    });
    vi.stubGlobal("fetch", fetchMock);
    await expect(notifyWeb(["excalibur"])).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [request] = fetchMock.mock.calls[0]!;
    expect(request).toBeInstanceOf(Request);
    expect(request.method).toBe("POST");
    expect(request.url).toBe("https://web.example/api/revalidate");
    expect(request.headers.get("authorization")).toBe("Bearer s3cret");
    expect(request.headers.get("content-type")).toMatch(/^application\/json/);
    expect(request.cache).toBe("no-store");
    expect(bodies).toEqual([{ slugs: ["excalibur"] }]);
  });

  it("공개 사이트가 실패로 답하거나 꺼져 있어도 던지지 않고 로그를 남긴 뒤 false를 돌려준다(다시 시도 없음)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(notifyWeb(["a"])).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith("[revalidate] 공개 사이트 응답 503");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(notifyWeb(["a"])).resolves.toBe(false);
    expect(warn).toHaveBeenLastCalledWith("[revalidate] 공개 사이트에 알리지 못했습니다.", expect.stringContaining("network error"));
  });

  it("주소나 비밀값이 없으면 보내지 않고, 알릴 공개 사이트가 없으므로 실패로 치지 않는다", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("REVALIDATE_SECRET", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(notifyWeb(["a"])).resolves.toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
