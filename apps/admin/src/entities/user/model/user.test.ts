import { describe, expect, it } from "vitest";

import { canEdit, READ_ONLY_MESSAGE, ROLE_LABEL } from "./user";

describe("canEdit", () => {
  it("큐레이터만 편집할 수 있다", () => {
    expect(canEdit({ role: "curator" })).toBe(true);
  });

  it("게스트와 로그인하지 않은 사람은 편집할 수 없다", () => {
    expect(canEdit({ role: "guest" })).toBe(false);
    expect(canEdit(null)).toBe(false);
    expect(canEdit(undefined)).toBe(false);
  });
});

describe("역할 표시", () => {
  it("게스트는 읽기 전용이라고 알린다", () => {
    expect(ROLE_LABEL).toEqual({ curator: "큐레이터", guest: "게스트(읽기 전용)" });
    expect(READ_ONLY_MESSAGE).toContain("저장되지 않았습니다");
  });
});
