// 모든 화면에 적용되는 전역 스타일입니다(브라우저 기본 스타일 정리, 본문 글꼴, 초점 표시, 움직임 줄이기).
// createGlobalStyle은 클래스 없이 문서 전체에 CSS를 넣는 styled-components 함수입니다. 이 CSS 안의 주석은 CSS 문법(/* */)으로 씁니다.

"use client";

import { createGlobalStyle } from "styled-components";

export const GlobalStyle = createGlobalStyle`
  *, *::before, *::after { box-sizing: border-box; }
  /* 아래쪽 고정 메뉴에 초점이 가리지 않게 스크롤 여백을 둔다(KWCAG 6.1.2). */
  html { -webkit-text-size-adjust: 100%; color-scheme: dark; scroll-padding-bottom: 96px; }
  html, body { margin: 0; padding: 0; }
  body {
    background: ${({ theme }) => theme.color.bg};
    color: ${({ theme }) => theme.color.text};
    font-family: ${({ theme }) => theme.font.body};
    font-size: 16px;
    line-height: 1.65;
    word-break: keep-all;
    overflow-wrap: anywhere;
    -webkit-font-smoothing: antialiased;
    /* 송명은 굵기가 하나라 굵은 제목에서 가짜 굵기를 만들지 않는다. */
    font-synthesis-weight: none;
  }
  img, svg, canvas { display: block; max-width: 100%; }
  a { color: inherit; }
  button { font: inherit; color: inherit; }
  h1, h2, h3, h4, p, ul, ol, figure, dl, dd { margin: 0; }
  ul, ol { padding: 0; }
  :focus-visible {
    outline: 3px solid ${({ theme }) => theme.color.focus};
    outline-offset: 3px;
  }
  .sr-only {
    position: absolute !important;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  ::selection { background: ${({ theme }) => theme.color.accent}; color: #fff; }

  /*
    화면 전환(React <ViewTransition> + 브라우저 View Transitions API).
    브라우저는 전환 동안 화면 위에 ::view-transition 이라는 겹침 층을 만들고, 바뀌기 전 사진(old)과 바뀐 뒤 사진(new)을
    그 안에서 움직인다. 괄호 안의 .page, .artifact-morph는 React가 붙인 클래스(view-transition-class)다.
  */
  /* 겹침 층이 클릭을 가로채지 않게 한다. 전환 중에 누른 것도 실제 화면에 닿는다. */
  ::view-transition { pointer-events: none; }
  /* 화면 전체: 떠나는 화면은 빨리(0.18초) 흐려지고, 들어오는 화면은 조금 뒤에 천천히(0.32초) 나타난다. */
  ::view-transition-old(.page) { animation: 180ms ease-in both rz-page-out; }
  ::view-transition-new(.page) { animation: 320ms ease-out 60ms both rz-page-in; }
  @keyframes rz-page-out { to { opacity: 0; } }
  @keyframes rz-page-in { from { opacity: 0; } }
  /*
    카드 사진 → 딥줌 뷰어: 브라우저가 자리와 크기를 이어 주는 그룹(group)의 시간만 정한다.
    0.55초, 처음에 빠르고 끝에서 천천히 멈추는 곡선이라 사진이 펼쳐지듯 커진다.
    두 사진이 겹쳐 바뀌는 동안 픽셀이 흔들려 보이지 않게 가운데쯤 살짝 흐린다.
  */
  ::view-transition-group(.artifact-morph) { animation-duration: 550ms; animation-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1); }
  ::view-transition-image-pair(.artifact-morph) { animation: 550ms both rz-morph-blur; }
  @keyframes rz-morph-blur { 40% { filter: blur(2px); } }

  /* 사용자가 움직임을 줄였거나 사이트에서 끄면 전환·스크롤 애니메이션을 멈춘다(KWCAG 6.2.2). */
  html[data-motion="reduce"] *, html[data-motion="reduce"] *::before, html[data-motion="reduce"] *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
    scroll-behavior: auto !important;
  }
  /* 화면 전환의 겹침 층은 위의 * 선택자에 걸리지 않는다(문서 밖의 의사 요소). 따로 애니메이션을 없애 바로 바뀌게 한다. */
  html[data-motion="reduce"]::view-transition-group(*),
  html[data-motion="reduce"]::view-transition-old(*),
  html[data-motion="reduce"]::view-transition-new(*),
  html[data-motion="reduce"]::view-transition-image-pair(*) {
    animation: none !important;
  }
`;
