import { describe, expect, it } from "vitest";

import { boxesOverlap, imageRectToViewport, padRect, regionToImageRect } from "./geometry";

const size = { width: 4000, height: 2000 };

describe("viewer geometry", () => {
  it("백분율 영역을 이미지 픽셀로 바꾼다", () => {
    expect(regionToImageRect({ x: 10, y: 50, w: 25, h: 10 }, size)).toEqual({ x: 400, y: 1000, width: 1000, height: 200 });
  });

  it("여백을 두되 이미지 밖으로 넓히지 않는다", () => {
    expect(padRect({ x: 0, y: 0, width: 1000, height: 1000 }, size, 0.5)).toEqual({ x: 0, y: 0, width: 1500, height: 1500 });
    expect(padRect({ x: 3500, y: 1500, width: 500, height: 500 }, size, 0.5)).toEqual({ x: 3250, y: 1250, width: 750, height: 750 });
  });

  it("원본 픽셀을 뷰포트 좌표(이미지 너비 1)로 바꾼다: 대신 연 미리보기의 크기와 상관없다", () => {
    expect(imageRectToViewport({ x: 400, y: 1000, width: 1000, height: 200 }, size)).toEqual({
      x: 0.1,
      y: 0.25,
      width: 0.25,
      height: 0.05,
    });
  });

  it("주석 번호가 도구 막대 밑으로 들어갔는지 화면 사각형이 겹치는지로 판단한다", () => {
    const toolbarButton = { left: 84, top: 32, right: 128, bottom: 76 };
    expect(boxesOverlap({ left: 112, top: 50, right: 144, bottom: 82 }, toolbarButton)).toBe(true);
    // 맞닿기만 하면 가리지 않는다.
    expect(boxesOverlap({ left: 128, top: 50, right: 160, bottom: 82 }, toolbarButton)).toBe(false);
    // 숨은 미니맵(크기 0)은 가리지 않는다.
    expect(boxesOverlap({ left: 112, top: 50, right: 144, bottom: 82 }, { left: 0, top: 0, right: 0, bottom: 0 })).toBe(false);
  });
});
