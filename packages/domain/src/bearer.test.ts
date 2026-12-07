import { describe, expect, it } from "vitest";

import { hasBearerSecret } from "./bearer";

const request = (authorization?: string) => new Request("http://localhost/", authorization ? { headers: { authorization } } : undefined);

describe("hasBearerSecret", () => {
  it("Bearer 헤더의 비밀값이 같으면 통과한다(대소문자·공백 무시)", () => {
    expect(hasBearerSecret(request("Bearer s3cret"), "s3cret")).toBe(true);
    expect(hasBearerSecret(request("bearer   s3cret"), "s3cret")).toBe(true);
  });

  it("비밀값이 다르거나 길이가 다르면 거절한다", () => {
    expect(hasBearerSecret(request("Bearer s3creT"), "s3cret")).toBe(false);
    expect(hasBearerSecret(request("Bearer s3cret-longer"), "s3cret")).toBe(false);
  });

  it("헤더가 없거나 서버에 비밀값이 설정되지 않았으면 거절한다", () => {
    expect(hasBearerSecret(request(), "s3cret")).toBe(false);
    expect(hasBearerSecret(request("Bearer "), "s3cret")).toBe(false);
    expect(hasBearerSecret(request("Bearer s3cret"), undefined)).toBe(false);
    expect(hasBearerSecret(request("Bearer s3cret"), "")).toBe(false);
  });
});
