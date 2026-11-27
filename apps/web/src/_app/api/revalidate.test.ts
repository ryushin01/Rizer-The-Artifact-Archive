// @vitest-environment node
import { CACHE_TAGS } from "@rizer/domain";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({ revalidateTag: (...args: unknown[]) => revalidateTag(...args) }));

const { revalidateHandler } = await import("./revalidate");

const SECRET = "test-revalidate-secret";
const call = (body: unknown, token = SECRET) =>
  revalidateHandler(
    new NextRequest("http://localhost:3001/api/revalidate", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

describe("관리 화면의 캐시 비우기 알림", () => {
  beforeEach(() => {
    vi.stubEnv("REVALIDATE_SECRET", SECRET);
    revalidateTag.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("비밀값이 맞으면 목록과 바뀐 유물의 캐시 태그를 바로 비운다", async () => {
    const response = await call({ slugs: ["excalibur", "gram"] });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      revalidated: [CACHE_TAGS.artifacts, CACHE_TAGS.artifact("excalibur"), CACHE_TAGS.artifact("gram")],
    });
    expect(revalidateTag).toHaveBeenCalledWith(CACHE_TAGS.artifacts, { expire: 0 });
    expect(revalidateTag).toHaveBeenCalledWith(CACHE_TAGS.artifact("gram"), { expire: 0 });
  });

  it("비밀값이 틀리거나 설정되지 않았으면 401이고 아무것도 비우지 않는다", async () => {
    expect((await call({ slugs: [] }, "wrong")).status).toBe(401);
    vi.stubEnv("REVALIDATE_SECRET", "");
    expect((await call({ slugs: [] }, "")).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("유물 목록이 아닌 본문은 400이고, 본문이 없으면 목록만 비운다", async () => {
    expect((await call({ slugs: "excalibur" })).status).toBe(400);
    expect(revalidateTag).not.toHaveBeenCalled();
    const response = await call("not json");
    expect(await response.json()).toEqual({ revalidated: [CACHE_TAGS.artifacts] });
  });
});
