// 현재 시각을 알려 주는 훅입니다. 메뉴 막대의 시계와 Dock의 달력이 함께 씁니다.

"use client";

import { useSyncExternalStore } from "react";

/** 30초마다 바뀌는 현재 시각. 서버 렌더와 첫 하이드레이션에서는 null이라 시각이 어긋나지 않습니다. */
let now: Date | null = null;
// 시각이 바뀌면 알려 줄 함수들. 모듈 변수라 이 훅을 쓰는 모든 컴포넌트가 타이머 하나를 함께 씁니다.
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

// 구독: 첫 구독자가 생기면 타이머를 켜고, 마지막 구독자가 떠나면 끕니다.
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) {
    now = new Date();
    timer = setInterval(() => {
      now = new Date();
      for (const l of listeners) l();
    }, 30_000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

/** 현재 시각. useSyncExternalStore로 React 밖의 값(모듈 변수)을 구독합니다. 셋째 인수는 서버에서 쓸 값(null)입니다. */
export function useNow(): Date | null {
  return useSyncExternalStore(
    subscribe,
    () => now,
    () => null,
  );
}
