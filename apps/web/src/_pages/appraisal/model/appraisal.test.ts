// 감정 미션의 확대 판정·기록 저장·자료를 확인하는 단위 테스트입니다.

import { regionSchema } from "@rizer/domain";
import { SEED_ARTIFACTS } from "@rizer/domain/seed";
import { describe, expect, it } from "vitest";

import { imageRectToViewport, padRect, regionToImageRect } from "@/entities/artifact";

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

  it("가로로 길거나 세로로 긴 영역도 그 방향으로 화면을 채우면 들여다본 것이다", () => {
    expect(inspects({ x: 20, y: 0, w: 60, h: 90 }, { x: 30, y: 40, w: 40, h: 6 })).toBe(true);
    expect(inspects({ x: 0, y: 20, w: 90, h: 60 }, { x: 40, y: 30, w: 6, h: 40 })).toBe(true);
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

  /** 사각형(뷰포트 좌표)을 담는 가장 작은 화면. 뷰어가 그 사각형에 맞출 때와 같은 계산입니다. */
  const contain = (r: { x: number; y: number; width: number; height: number }, screen: number, tall: number) => {
    const width = Math.max(r.width, r.height * screen);
    const height = width / screen;
    const x = r.x + (r.width - width) / 2;
    const y = r.y + (r.height - height) / 2;
    return { x: x * 100, y: (y / tall) * 100, w: width * 100, h: (height / tall) * 100 };
  };

  // 사진과 화면의 비율이 달라도(세로 휴대폰, 넓은 창, 대체 그림) 모든 단서를 찾을 수 있어야 합니다.
  it.each([0.6, 1, 1.8])("단서마다 그곳으로 확대하면 드러나고, 사진 전체로는 드러나지 않는다(화면 비율 %s)", (screen) => {
    for (const tall of [0.66, 1, 1.5]) {
      const size = { width: 1000, height: 1000 * tall };
      for (const { slug, clues } of MISSIONS) {
        for (const { region, hint } of clues) {
          const target = imageRectToViewport(padRect(regionToImageRect(region, size), size), size);
          const name = `${slug} ${hint.ko} 사진 ${tall}`;
          expect(inspects(contain(target, screen, tall), region), name).toBe(true);
          expect(inspects(contain({ x: 0, y: 0, width: 1, height: tall }, screen, tall), region), name).toBe(false);
        }
      }
    }
  });

  it("잔의 받침을 확대해도 위쪽 단서가 덤으로 드러나지 않는다(가로로 넓은 사진)", () => {
    const size = { width: 3000, height: 2250 };
    const [, figures, foot] = MISSIONS.find(({ slug }) => slug === "holy-grail")!.clues;
    const view = contain(imageRectToViewport(padRect(regionToImageRect(foot!.region, size), size), size), 1.04, 0.75);
    expect(inspects(view, foot!.region)).toBe(true);
    expect(inspects(view, figures!.region)).toBe(false);
  });

  it("맞는 의뢰와 틀린 의뢰가 섞여 있다", () => {
    const genuine = MISSIONS.filter((mission) => mission.genuine).length;
    expect(genuine).toBeGreaterThan(1);
    expect(genuine).toBeLessThan(MISSIONS.length - 1);
  });
});
