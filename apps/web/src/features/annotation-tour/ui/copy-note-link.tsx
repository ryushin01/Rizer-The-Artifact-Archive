// "이 주석 링크 복사" 버튼입니다.

"use client";

import { useState } from "react";
import styled from "styled-components";

import { useMessages } from "@/shared/i18n";

/**
 * 지금 연 주석으로 바로 오는 주소를 복사합니다. 주소는 TourSync가 이미 `?note=N`으로 맞춰 둡니다.
 * 결과는 화면 낭독기에도 알립니다. 클립보드를 쓸 수 없으면 주소를 직접 복사하라고 안내합니다.
 */
export function CopyNoteLink() {
  const t = useMessages().tour;
  // 복사 결과 안내 문구. 처음에는 비어 있습니다.
  const [message, setMessage] = useState("");
  // 클립보드 쓰기는 비동기이고, 권한이 없거나 안전하지 않은 연결(http)에서는 실패할 수 있어 try/catch로 감쌉니다.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setMessage(t.copied);
    } catch {
      setMessage(t.copyFailed);
    }
  };
  return (
    <Wrap>
      <button type="button" onClick={copy}>
        {t.copy}
      </button>
      {/* 처음부터 있는 알림 영역입니다. 안의 글자가 바뀌면 화면 낭독기가 읽어 줍니다. */}
      <span role="status">{message}</span>
    </Wrap>
  );
}

const Wrap = styled.span`
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  button {
    min-height: 32px;
    padding: 4px 12px;
    border: 1px solid ${({ theme }) => theme.color.lineStrong};
    border-radius: 999px;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 13px;
    cursor: pointer;
  }
  button:hover {
    border-color: ${({ theme }) => theme.color.text};
  }
  button:focus-visible {
    /* 초점 표시는 사이트 전체와 같은 파랑 3px(테마 focus). 강조색(빨강)은 큰 글자·도형에만 쓴다. */
    outline: 3px solid ${({ theme }) => theme.color.focus};
    outline-offset: 2px;
  }
  span {
    font-size: 13px;
    color: ${({ theme }) => theme.color.muted};
  }
`;
