// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

// 정적 데모(NEXT_PUBLIC_DEMO=1) 빌드가 server.ts·search.ts·request-time.ts 대신 고르는 모듈
import { atRequestTime } from "./request-time.demo";
import { requestArtifacts } from "./search.demo";
import { getArtifact, getArtifacts } from "./server.demo";

describe("정적 데모의 공개 유물 읽기", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("관리 화면 없이 저장해 둔 사본으로 목록·상세를 그리고, 사본이 원본이라 오프라인 안내를 붙이지 않는다", async () => {
    const list = await getArtifacts({ limit: 3 });
    expect(list.total).toBe(300);
    expect(list.items).toHaveLength(3);
    expect(list.offline).toBeUndefined();

    const detail = await getArtifact("excalibur", "en");
    expect(detail).toMatchObject({ artifact: { slug: "excalibur", title: "Excalibur" } });
    expect(detail !== "offline" && detail?.offline).toBeFalsy();
    expect(await getArtifact("no-such-artifact")).toBeNull();
    await expect(atRequestTime()).resolves.toBeUndefined();
  }, 60_000);

  it("브라우저 검색은 서버 없이 사본에서 같은 규칙으로 찾는다", async () => {
    const { items, total } = await requestArtifacts(vi.fn(), { gallery: "arthurian", limit: 2 });
    expect(total).toBeGreaterThan(2);
    expect(items).toHaveLength(2);
    expect(items.every((a) => a.gallery === "arthurian")).toBe(true);
    const named = await requestArtifacts(vi.fn(), { q: "엑스칼리버" });
    expect(named.items[0]?.slug).toBe("excalibur");
  }, 60_000);

  it("타일을 따로 낸 사이트(STATIC_TILES_URL)가 있으면 사본의 시드 타일 주소를 그 주소로 바꾼다", async () => {
    vi.stubEnv("STATIC_TILES_URL", "https://tiles.example.com/");
    vi.resetModules();
    const { snapshotDetail } = await import("./snapshot-search");
    const detail = await snapshotDetail("excalibur");
    expect(detail?.artifact.image?.dziUrl).toMatch(/^https:\/\/tiles\.example\.com\/tiles\/art_excalibur\/.+\/image\.dzi$/);
    expect(detail?.related.every((a) => !a.image || a.image.thumbUrl?.startsWith("https://tiles.example.com/tiles/"))).toBe(true);
  }, 60_000);
});
