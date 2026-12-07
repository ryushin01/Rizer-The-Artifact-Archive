// 글 안에서 검색어와 맞은 부분을 <mark>로 감싸 강조하는 부품입니다(아카이브 검색 결과의 카드).

"use client";

import { Fragment } from "react";
import styled from "styled-components";

/** 정규식에서 특별한 뜻을 가진 글자(. * + ? 등)를 글자 그대로 찾도록 앞에 \를 붙입니다. */
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * text에서 query와 맞은 부분(대소문자 무시)을 모두 강조합니다. 검색과 같은 규칙(앞뒤 공백을 뺀 검색어가 글 안에 그대로 들어 있음)입니다.
 * query가 비어 있으면 글을 그대로 돌려줍니다.
 *
 * `<mark>`는 "이 부분이 지금 관련 있다"는 HTML 요소입니다. 색만으로 뜻을 전하지 않도록 밑줄도 함께 긋습니다(KWCAG 5.3.1 색에 무관한 인식).
 */
export function Highlight({ text, query }: { text: string; query?: string }) {
  const needle = query?.trim();
  if (!needle) return text;
  // 괄호로 감싼 정규식으로 split하면 맞은 부분도 배열에 남습니다: "아더왕의 검".split(/(검)/) → ["아더왕의 ", "검", ""]
  // 그래서 홀수 번째 칸(1, 3, …)이 맞은 부분입니다. "gi"는 모두(g) 대소문자 무시(i)입니다.
  const parts = text.split(new RegExp(`(${escapeRegExp(needle)})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        // 칸의 순서는 바뀌지 않으므로 순번을 key로 써도 됩니다.
        i % 2 === 1 ? <Mark key={i}>{part}</Mark> : <Fragment key={i}>{part}</Fragment>,
      )}
    </>
  );
}

/** 강조색(빨강)을 옅게 깔고 밑줄을 긋습니다. 글자색은 그대로 두어 대비가 바뀌지 않습니다. */
const Mark = styled.mark`
  background: rgba(226, 40, 60, 0.28);
  color: inherit;
  text-decoration: underline;
  text-decoration-color: ${({ theme }) => theme.color.accentText};
  text-underline-offset: 3px;
  border-radius: 2px;
`;
