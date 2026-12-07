// 스토어를 React 트리에 내려 주는 컴포넌트입니다.

"use client";

import { type ReactNode, useState } from "react";
import { Provider } from "react-redux";

import { makeStore } from "./make-store";

/** 앱 전체 스토어. 화면별 데이터(목록·주석)는 각 화면이 hydrated·loaded 액션으로 채웁니다. */
export function StoreProvider({ children }: { children: ReactNode }) {
  // useState에 "함수"를 넘기면 처음 그릴 때 한 번만 실행됩니다(지연 초기화). 다시 그려도 같은 스토어를 계속 씁니다.
  const [store] = useState(() => makeStore());
  return <Provider store={store}>{children}</Provider>;
}
