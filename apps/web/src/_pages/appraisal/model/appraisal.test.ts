// 감정 미션의 확대 판정·기록 저장·자료를 확인하는 단위 테스트입니다.

import { regionSchema } from "@rizer/domain";
import { SEED_ARTIFACTS } from "@rizer/domain/seed";
import { describe, expect, it } from "vitest";

import { formatRecord, inspects, parseRecord } from "./inspect";
import { MISSIONS } from "./missions";

describe("inspects", () => {
  const region = { x: 40, y: 40, w: 20, h: 20 };

  it("영역이 화면을 채울 만큼 확대했을 때만 들여다본 것으로 친다", () => {
    expect(inspects({ x: 35, y: 35, w: 30, h: 30 }, region)).toBe(true);
    expect(inspects({ x: 0, y: 0, w: 100, h: 100 }, region)).toBe(false);
  });

  it("확대했어도 다른 곳을 보고 있거나 일부만 걸치면 아니다", () => {
    expect(inspects({ x: 0, y: 0, w: 30, h: 30 }, region)).toBe(false);
    expect(inspects({ x: 52, y: 35, w: 30, h: 30 }, region)).toBe(false);
  });

  it("영역이 커도 사진 전체를 보는 상태에서는 찾은 것이 아니다", () => {
    expect(inspects({ x: 0, y: 0, w: 100, h: 100 }, { x: 10, y: 10, w: 70, h: 70 })).toBe(false);
  });
});

describe("감정 기록", () => {
  it("저장했다 읽으면 그대로이고, 망가진 값은 버린다", () => {
    const record = new Map([
      ["gungnir", true],
      ["excalibur", false],
    ]);
    expect(parseRecord(formatRecord(record))).toEqual(record);
    expect(parseRecord(null).size).toBe(0);
    expect([...parseRecord("gungnir:1,망가진값,:1,excalibur:2")]).toEqual([["gungnir", true]]);
  });
});

describe("미션 자료", () => {
  it("사진을 빌려 오는 유물이 모두 공개되어 있고, 단서 영역이 사진 안에 있다", () => {
    const published = new Set(SEED_ARTIFACTS.filter((artifact) => artifact.status === "published").map((artifact) => artifact.slug));
    for (const mission of MISSIONS) {
      expect(published, mission.slug).toContain(mission.slug);
      for (const clue of mission.clues) expect(regionSchema.safeParse(clue.region).success, mission.slug).toBe(true);
    }
  });

  it("맞는 의뢰와 틀린 의뢰가 섞여 있다", () => {
    const genuine = MISSIONS.filter((mission) => mission.genuine).length;
    expect(genuine).toBeGreaterThan(1);
    expect(genuine).toBeLessThan(MISSIONS.length - 1);
  });
});
