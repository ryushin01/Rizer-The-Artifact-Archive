// 네이티브 <select>를 감싸 화살표를 직접 그리는 공통 상자입니다(전시 목록 거름·나란히 보기).

"use client";

import type { ReactNode } from "react";
import styled from "styled-components";

import { IconChevronDown } from "./icons";

/** 화살표 그림의 너비(IconChevronDown은 상자 끝이 곧 그림 끝입니다) */
const ICON = 14;

/**
 * 브라우저 기본 화살표는 위치를 맞출 수 없어 appearance: none으로 지우고, 화살표를 칸 오른쪽 끝에서
 * 왼쪽 글자와 같은 거리(테두리 + 안쪽 여백)에 둡니다. 화살표는 꾸밈이라 누르기·낭독에서 뺍니다.
 * $inset은 안쪽 여백, $height는 칸의 최소 높이입니다. <label> 안에서는 as="span"으로 씁니다.
 */
const Box = styled.span<{ $inset: number; $height: number }>`
  display: block;
  position: relative;
  select {
    width: 100%;
    min-height: ${({ $height }) => $height}px;
    padding: 0 ${({ $inset }) => $inset + ICON + 8}px 0 ${({ $inset }) => $inset}px;
    border: 1px solid ${({ theme }) => theme.color.lineStrong};
    border-radius: ${({ theme }) => theme.radius.sm};
    background: ${({ theme }) => theme.color.surface};
    color: inherit;
    font: inherit;
    appearance: none;
    cursor: pointer;
  }
  svg {
    position: absolute;
    top: 50%;
    right: ${({ $inset }) => $inset + 1}px;
    width: ${ICON}px;
    height: ${(ICON * 9) / 14}px;
    transform: translateY(-50%);
    color: ${({ theme }) => theme.color.muted};
    pointer-events: none;
  }
  /* 강제 색 모드에서는 운영 체제가 그리는 기본 모양으로 되돌립니다. */
  @media (forced-colors: active) {
    select {
      appearance: auto;
    }
    svg {
      display: none;
    }
  }
`;

export function SelectBox({ children, inset = 14, height = 52 }: { children: ReactNode; inset?: number; height?: number }) {
  return (
    <Box $inset={inset} $height={height}>
      {children}
      <IconChevronDown />
    </Box>
  );
}
