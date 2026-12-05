// @vitest-environment node
import { signPreview } from "@rizer/domain/preview";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const draft = { enable: vi.fn(), disable: vi.fn() };
vi.mock("next/headers", () => ({ draftMode: async () => draft }));

const { exitPreviewHandler, previewHandler } = await import("./preview");

const SECRET = "test-revalidate-secret";

async function previewUrl({
  slug = "excalibur",
  locale,
  secret = SECRET,
  exp = Date.now() + 60_000,
}: { slug?: string; locale?: string; secret?: string; exp?: number } = {}) {
  const sig = await signPreview(secret, slug, exp);
  const params = new URLSearchParams({ slug, exp: String(exp), sig, ...(locale && { locale }) });
  return new NextRequest(`http://localhost:3001/api/preview?${params}`);
}

describe("초안 미리보기 시작", () => {
  beforeEach(() => {
    vi.stubEnv("REVALIDATE_SECRET", SECRET);
    draft.enable.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("관리 화면이 서명한 링크면 초안 모드를 켜고 유물 화면으로 보낸다", async () => {
    const response = await previewHandler(await previewUrl());
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3001/artifacts/excalibur");
    expect(draft.enable).toHaveBeenCalledOnce();
  });

  it("영어판 링크는 영어판 유물 화면으로 보낸다", async () => {
    const response = await previewHandler(await previewUrl({ locale: "en" }));
    expect(response.headers.get("location")).toBe("http://localhost:3001/en/artifacts/excalibur");
  });

  it("다른 비밀값으로 서명했거나 만료된 링크는 401로 거절하고 초안 모드를 켜지 않는다", async () => {
    for (const request of [await previewUrl({ secret: "other" }), await previewUrl({ exp: Date.now() - 1 })]) {
      const response = await previewHandler(request);
      expect(response.status).toBe(401);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.text()).toContain("만료");
    }
    expect(draft.enable).not.toHaveBeenCalled();
  });

  it("비밀값이 설정되지 않았거나 주소가 슬러그 모양이 아니면 거절한다", async () => {
    const request = await previewUrl();
    vi.stubEnv("REVALIDATE_SECRET", "");
    expect((await previewHandler(request)).status).toBe(401);
    vi.stubEnv("REVALIDATE_SECRET", SECRET);
    expect((await previewHandler(await previewUrl({ slug: "../admin" }))).status).toBe(401);
  });
});

describe("초안 미리보기 끝내기", () => {
  const exit = (next?: string) => {
    const body = new FormData();
    if (next !== undefined) body.set("next", next);
    return exitPreviewHandler(new NextRequest("http://localhost:3001/api/preview/exit", { method: "POST", body }));
  };

  it("초안 모드를 끄고 같은 사이트의 주소로 돌려보낸다", async () => {
    const response = await exit("/en/artifacts/excalibur");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("http://localhost:3001/en/artifacts/excalibur");
    expect(draft.disable).toHaveBeenCalled();
  });

  it("다른 사이트 주소나 빈 값은 첫 화면으로 보낸다", async () => {
    expect((await exit("https://evil.example/")).headers.get("location")).toBe("http://localhost:3001/");
    expect((await exit()).headers.get("location")).toBe("http://localhost:3001/");
  });
});
