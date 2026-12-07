// 주석 영역의 좌표를 바꾸는 순수 함수들입니다. 주석 영역은 사진 크기와 상관없도록 백분율(0~100)로 저장되어 있습니다.

import type { Region } from "@rizer/domain";

/** 백분율 영역 → 이미지 픽셀 사각형 */
export function regionToImageRect(region: Region, size: { width: number; height: number }) {
  return {
    x: (region.x / 100) * size.width,
    y: (region.y / 100) * size.height,
    width: (region.w / 100) * size.width,
    height: (region.h / 100) * size.height,
  };
}

/** 주석으로 확대할 때 둘레에 여백을 둡니다(영역 크기의 비율). 이미지 밖으로는 넓히지 않습니다(Math.max·Math.min으로 가장자리에서 자릅니다). */
export function padRect(
  rect: { x: number; y: number; width: number; height: number },
  size: { width: number; height: number },
  ratio = 0.35,
) {
  const padX = rect.width * ratio;
  const padY = rect.height * ratio;
  const x = Math.max(0, rect.x - padX);
  const y = Math.max(0, rect.y - padY);
  return {
    x,
    y,
    width: Math.min(size.width, rect.x + rect.width + padX) - x,
    height: Math.min(size.height, rect.y + rect.height + padY) - y,
  };
}

/**
 * 원본 픽셀 사각형 → OpenSeadragon 뷰포트 좌표(이미지 너비가 1). 받은 그림의 실제 크기와 상관없이 원본 크기로 계산하므로,
 * 딥줌 타일 대신 미리보기·저해상도 이미지로 바꿔 열어도 주석 영역이 같은 자리에 놓입니다.
 */
export function imageRectToViewport(
  rect: { x: number; y: number; width: number; height: number },
  size: { width: number; height: number },
) {
  const scale = 1 / size.width;
  return { x: rect.x * scale, y: rect.y * scale, width: rect.width * scale, height: rect.height * scale };
}

// 화면 좌표의 사각형(getBoundingClientRect가 주는 모양의 일부)
type Box = { left: number; top: number; right: number; bottom: number };

/** 두 사각형(화면 좌표)이 겹치는지. 맞닿기만 하거나 크기가 없는(숨은 요소) 사각형은 겹치지 않는다고 봅니다. */
export function boxesOverlap(a: Box, b: Box): boolean {
  const empty = (r: Box) => r.right <= r.left || r.bottom <= r.top;
  if (empty(a) || empty(b)) return false;
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}
