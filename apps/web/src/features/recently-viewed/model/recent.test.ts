import { beforeEach, describe, expect, it } from "vitest";

import { clearRecent, readRecent, RECENT_LIMIT, rememberVisit } from "./recent";

describe("최근 본 유물 기록", () => {
  beforeEach(() => localStorage.clear());

  it("방금 본 유물이 맨 앞에 오고, 다시 보면 앞으로 옮긴다(중복 없음)", () => {
    rememberVisit("ko", { slug: "excalibur", title: "엑스칼리버" });
    rememberVisit("ko", { slug: "holy-grail", title: "성배" });
    rememberVisit("ko", { slug: "excalibur", title: "엑스칼리버" });
    expect(readRecent("ko").map((it) => it.slug)).toEqual(["excalibur", "holy-grail"]);
  });

  it(`최대 ${RECENT_LIMIT}건만 기억하고 오래된 것부터 지운다`, () => {
    for (let i = 0; i < RECENT_LIMIT + 2; i++) rememberVisit("ko", { slug: `a${i}`, title: `유물 ${i}` });
    const slugs = readRecent("ko").map((it) => it.slug);
    expect(slugs).toHaveLength(RECENT_LIMIT);
    expect(slugs[0]).toBe(`a${RECENT_LIMIT + 1}`);
    expect(slugs).not.toContain("a0");
  });

  it("언어마다 따로 기억한다", () => {
    rememberVisit("ko", { slug: "excalibur", title: "엑스칼리버" });
    expect(readRecent("en")).toEqual([]);
  });

  it("저장된 값이 깨졌거나 모양이 다르면 빈 목록으로 본다", () => {
    localStorage.setItem("rizer:recent:ko", "{not json");
    expect(readRecent("ko")).toEqual([]);
    localStorage.setItem("rizer:recent:ko", JSON.stringify([{ slug: 1, title: "x" }]));
    expect(readRecent("ko")).toEqual([]);
  });

  it("지우면 빈 목록이 된다", () => {
    rememberVisit("ko", { slug: "excalibur", title: "엑스칼리버" });
    clearRecent("ko");
    expect(readRecent("ko")).toEqual([]);
  });
});
