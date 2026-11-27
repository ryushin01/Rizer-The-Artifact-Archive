// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isTrustedServer } from "./server-auth";

vi.mock("server-only", () => ({}));

const request = (authorization?: string) =>
  new Request("https://admin.example/api/artifacts", authorization ? { headers: { authorization } } : {});

beforeEach(() => {
  vi.stubEnv("REVALIDATE_SECRET", "s3cret");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isTrustedServer", () => {
  it("공유 비밀값을 Bearer로 보낸 공개 사이트 서버를 믿는다", () => {
    expect(isTrustedServer(request("Bearer s3cret"))).toBe(true);
    expect(isTrustedServer(request("bearer   s3cret"))).toBe(true);
  });

  it("비밀값이 다르거나 길이가 다르면 믿지 않는다", () => {
    expect(isTrustedServer(request("Bearer s3creX"))).toBe(false);
    expect(isTrustedServer(request("Bearer s3cret-longer"))).toBe(false);
  });

  it("토큰이 없으면 믿지 않는다", () => {
    expect(isTrustedServer(request())).toBe(false);
    expect(isTrustedServer(request("Bearer "))).toBe(false);
  });

  it("관리 화면에 비밀값이 설정되지 않았으면 누구도 믿지 않는다", () => {
    vi.stubEnv("REVALIDATE_SECRET", "");
    expect(isTrustedServer(request("Bearer "))).toBe(false);
    expect(isTrustedServer(request("Bearer anything"))).toBe(false);
  });
});
