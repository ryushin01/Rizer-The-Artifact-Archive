import { describe, expect, it } from "vitest";

import { ERA_IDS, inEra } from "./era";

describe("inEra", () => {
  it("경계의 해가 한 시대에만 든다", () => {
    const eraOf = (year: number) => ERA_IDS.filter((era) => inEra(year, era));
    expect(eraOf(-1)).toEqual(["ancient"]);
    expect(eraOf(0)).toEqual(["classical"]);
    expect(eraOf(1000)).toEqual(["classical"]);
    expect(eraOf(1001)).toEqual(["medieval"]);
    expect(eraOf(1500)).toEqual(["medieval"]);
    expect(eraOf(1501)).toEqual(["modern"]);
    expect(eraOf(-2400)).toEqual(["ancient"]);
  });
});
