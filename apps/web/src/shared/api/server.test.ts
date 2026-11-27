// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const cacheLife = vi.fn();
vi.mock("next/cache", () => ({ cacheLife: (...args: unknown[]) => cacheLife(...args), cacheTag: () => {} }));
let draftEnabled = false;
vi.mock("next/headers", () => ({ draftMode: async () => ({ isEnabled: draftEnabled }) }));
const fetchArtifacts = vi.fn();
const fetchArtifact = vi.fn();
vi.mock("./archive", () => ({
  fetchArtifacts: (...args: unknown[]) => fetchArtifacts(...args),
  fetchArtifact: (...args: unknown[]) => fetchArtifact(...args),
}));

const { getArtifact, getArtifacts } = await import("./server");

const offline = new Error("connect ECONNREFUSED");

describe("서버에서 읽는 공개 API", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchArtifacts.mockReset();
    fetchArtifact.mockReset();
    cacheLife.mockReset();
    draftEnabled = false;
    vi.stubEnv("REVALIDATE_SECRET", "server-secret");
  });

  it("관리 화면이 답하면 그 목록을 오래 캐시하고, 서버끼리의 비밀값과 8초 시간 제한으로 부른다", async () => {
    fetchArtifacts.mockResolvedValue({ items: [], total: 0 });
    expect(await getArtifacts({ q: "gram" })).toEqual({ items: [], total: 0 });
    expect(fetchArtifacts).toHaveBeenCalledWith({ q: "gram" }, { headers: { authorization: "Bearer server-secret" }, timeout: 8000 });
    expect(cacheLife).toHaveBeenCalledWith("days");
  });

  it("관리 화면에 닿지 못하면 저장해 둔 사본으로 답하고 몇 초만 캐시한다", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "");
    fetchArtifacts.mockRejectedValue(offline);
    const result = await getArtifacts({ gallery: "norse", limit: 2 });
    expect(result.offline).toBe(true);
    expect(result.items).toHaveLength(2);
    expect(result.items.every((a) => a.gallery === "norse")).toBe(true);
    expect(fetchArtifacts).toHaveBeenCalledWith({ gallery: "norse", limit: 2 }, { timeout: 8000 });
    expect(cacheLife).toHaveBeenCalledWith("seconds");
  });

  it("유물 하나: 관리 화면 응답, 초안 미리보기 표시, 없는 유물은 null", async () => {
    fetchArtifact.mockResolvedValueOnce({ artifact: { slug: "gram" }, annotations: [], related: [] });
    expect(await getArtifact("gram")).toEqual({ artifact: { slug: "gram" }, annotations: [], related: [] });
    draftEnabled = true;
    fetchArtifact.mockResolvedValueOnce({ artifact: { slug: "draft" }, annotations: [], related: [] });
    expect(await getArtifact("draft")).toMatchObject({ preview: true });
    expect(fetchArtifact).toHaveBeenLastCalledWith("draft", expect.anything(), "ko", { preview: true });
    fetchArtifact.mockResolvedValueOnce(null);
    expect(await getArtifact("nope")).toBeNull();
  });

  it("관리 화면이 꺼지면 사본의 유물을, 사본에도 없으면 \"offline\"을 돌려준다", async () => {
    fetchArtifact.mockRejectedValue(offline);
    const copy = await getArtifact("excalibur", "en");
    expect(copy).toMatchObject({ offline: true, artifact: { slug: "excalibur", title: "Excalibur" } });
    expect(await getArtifact("not-in-snapshot")).toBe("offline");
    expect(cacheLife).toHaveBeenCalledWith("seconds");
  });
});
