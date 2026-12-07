// 본문 바로가기 링크입니다.

"use client";

import styled from "styled-components";

import { useMessages } from "@/shared/i18n";

/** 반복되는 메뉴를 건너뛰고 본문(#main)으로 갑니다(KWCAG 6.4.1). 초점을 받을 때만 보입니다. */
export function SkipLink() {
  return <Skip href="#main">{useMessages().skipLink}</Skip>;
}

// 평소에는 화면 위쪽 밖으로 밀어 두고(translateY(-200%)), Tab으로 초점을 받으면 제자리로 내려옵니다.
// display: none으로 숨기면 초점을 받을 수 없으므로 위치만 옮깁니다.
const Skip = styled.a`
  position: fixed;
  top: 12px;
  left: 12px;
  z-index: 100;
  padding: 12px 18px;
  border-radius: 8px;
  background: ${({ theme }) => theme.color.text};
  color: ${({ theme }) => theme.color.ink};
  font-weight: 700;
  transform: translateY(-200%);
  &:focus {
    transform: none;
  }
`;
