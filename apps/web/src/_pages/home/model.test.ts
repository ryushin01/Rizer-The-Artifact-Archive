import { GALLERIES } from "@rizer/domain";
import { describe, expect, it } from "vitest";

import { REALM_NAMES_SHOWN, toRealmSummaries } from "./model";

describe("전시실별 요약", () => {
  it("전시실 목록 순서대로, 유물이 없는 전시실도 0점으로 넣는다", () => {
    const realms = toRealmSummaries([]);
    expect(realms.map((realm) => realm.id)).toEqual(GALLERIES.map((gallery) => gallery.id));
    expect(realms.every((realm) => realm.count === 0 && realm.names.length === 0)).toBe(true);
  });

  it("유물 수는 모두 세고, 이름은 앞의 몇 점만 담는다", () => {
    const titles = ["엑스칼리버", "성배", "갤러해드의 방패", "원탁", "클라렌트", "롱기누스의 창"];
    const artifacts = [
      ...titles.map((title) => ({ title, gallery: "arthurian" as const })),
      { title: "만파식적", gallery: "korean" as const },
    ];
    const realms = toRealmSummaries(artifacts);
    expect(realms.find((realm) => realm.id === "arthurian")).toEqual({
      id: "arthurian",
      count: titles.length,
      names: titles.slice(0, REALM_NAMES_SHOWN),
    });
    expect(realms.find((realm) => realm.id === "korean")).toEqual({ id: "korean", count: 1, names: ["만파식적"] });
  });
});
