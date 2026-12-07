// 화면 전환을 감싸는 레이아웃입니다. 라우트 그룹 (site)의 layout.tsx가 이 컴포넌트를 내보냅니다.
// 1.7.0부터 화면 전환 라이브러리(SSGOI) 대신 React 19.3에 들어 있는 <ViewTransition>과 브라우저의 View Transitions API를 씁니다.

"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, ViewTransition } from "react";
import styled from "styled-components";

/**
 * 화면 전환. 주소가 바뀌면 떠나는 화면은 흐려지며 사라지고, 들어오는 화면은 흐릿하게 나타납니다(전역 스타일의 `.page`).
 * 아카이브·관련 유물의 카드를 누르면 카드 사진이 상세 화면의 딥줌 뷰어로 커집니다(유물 카드와 뷰어의 공유 요소).
 *
 * 어떻게 움직이나: Next.js의 `<Link>`·`router.push()` 이동은 React의 "전환(Transition)"으로 처리됩니다. 전환 중에
 * `<ViewTransition>`이 나타나거나(enter) 사라지면(exit) React가 `document.startViewTransition()`을 불러, 브라우저가
 * 바뀌기 전 화면과 바뀐 뒤 화면을 사진 찍듯 잡아 CSS 애니메이션으로 잇습니다. 그동안 실제 화면은 이미 새 화면입니다.
 *
 * - 뒤로·앞으로 가기(브라우저 방문 기록)는 움직이지 않고 바로 바뀝니다. React가 스크롤·폼 복원을 지키려고 popstate 이동에서는
 *   전환을 건너뜁니다. 보던 자리는 브라우저가 그대로 되살립니다.
 * - 움직임을 줄이면(운영체제 설정이나 사이트의 움직임 버튼) `html[data-motion="reduce"]`가 되고, 전역 스타일이 전환 애니메이션을 끕니다.
 *   전환 자체는 그대로 두므로 화면 구조(이 컴포넌트가 그리는 요소)는 움직임 설정과 상관없이 같습니다.
 * - View Transitions API가 없는 브라우저에서는 움직임 없이 바로 바뀝니다.
 *
 * 라우트 그룹 (site)의 레이아웃으로 씁니다. 없는 주소([...missing])는 이 바깥에 둡니다.
 */
export function PageTransitions({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <Shell>
      {/*
        key가 바뀌면 React는 이 요소를 "다른 것"으로 보고 새로 만듭니다. 주소마다 key가 달라서, 이동하면 옛 화면의
        ViewTransition은 사라지고(exit) 새 화면의 것이 나타납니다(enter). 레이아웃은 이동해도 남아 있으므로, key 없이는
        enter·exit가 일어나지 않습니다.
        enter·exit에 준 "page"는 이 전환에 붙는 클래스로, 전역 스타일의 `::view-transition-old(.page)` 등이 움직임을 정합니다.
        default="none": 같은 화면 안에서 내용만 바뀌는 전환(검색 조건 바꾸기 등)에서는 화면 전체를 움직이지 않습니다.
      */}
      <ViewTransition key={pathname} enter="page" exit="page" default="none">
        <Page>{children}</Page>
      </ViewTransition>
    </Shell>
  );
}

/** relative·z-0: 쌓임 맥락을 이 안으로 묶습니다. overflow-x는 hidden이 아니라 clip이어야 스크롤 복원이 맞습니다. */
const Shell = styled.div`
  position: relative;
  z-index: 0;
  min-height: 100dvh;
  overflow-x: clip;
`;

/** 화면마다 바탕을 칠해, 전환 중에 찍힌 화면 사진에 뒤쪽이 비치지 않게 합니다. `${({ theme }) => …}`는 테마 값을 받아 쓰는 styled-components 문법입니다. */
const Page = styled.div`
  min-height: 100dvh;
  background: ${({ theme }) => theme.color.bg};
`;
