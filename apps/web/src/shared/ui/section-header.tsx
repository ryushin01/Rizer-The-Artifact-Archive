// 첫 화면의 섹션마다 쓰는 머리 부분입니다.

"use client";

import type { ReactNode } from "react";
import styled from "styled-components";

/**
 * 번호가 붙은 섹션 머리: "01 COLLECTION" + 제목 + 설명.
 * titleId는 제목의 id로, 섹션이 aria-labelledby로 가리켜 "이 영역의 이름"이 됩니다. tone은 어두운 바탕·밝은 바탕에 맞는 글자색입니다.
 */
export function SectionHeader({
  index,
  label,
  title,
  titleId,
  description,
  tone = "dark",
}: {
  index: string;
  label: string;
  title: ReactNode;
  titleId: string;
  description?: ReactNode;
  tone?: "dark" | "light";
}) {
  return (
    <Header $tone={tone}>
      <Eyebrow $tone={tone}>
        <b>{index}</b> {label}
      </Eyebrow>
      <h2 id={titleId}>{title}</h2>
      {/* 설명은 있을 때만 그립니다. */}
      {description && <p>{description}</p>}
    </Header>
  );
}

// 제네릭 `<{ $tone: … }>`로 이 스타일이 받는 속성의 타입을 정합니다.
const Header = styled.header<{ $tone: "dark" | "light" }>`
  display: grid;
  gap: 16px;
  max-width: 820px;
  h2 {
    font-size: clamp(28px, 4.2vw, 52px);
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: -0.02em;
  }
  p {
    font-size: clamp(15px, 1.3vw, 18px);
    color: ${({ theme, $tone }) => ($tone === "light" ? theme.color.inkMuted : theme.color.muted)};
  }
`;
const Eyebrow = styled.span<{ $tone: "dark" | "light" }>`
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: ${({ theme, $tone }) => ($tone === "light" ? theme.color.inkMuted : theme.color.muted)};
  b {
    font-weight: 400;
    color: ${({ theme, $tone }) => ($tone === "light" ? "#b3122a" : theme.color.accentText)};
  }
`;
