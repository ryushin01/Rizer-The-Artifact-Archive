// 지금 화면의 언어를 React 컨텍스트로 내려 주고, 언어에 맞는 문구·주소를 꺼내는 훅을 제공합니다.

"use client";

import type { Locale } from "@rizer/domain";
import { createContext, type ReactNode, use } from "react";

import { MESSAGES } from "./messages";
import { localePath } from "./path";

// 컨텍스트는 props를 일일이 넘기지 않고 트리 아래쪽 어디서나 값을 읽게 해 줍니다. 기본값은 한국어입니다.
const LocaleContext = createContext<Locale>("ko");

/** 루트 레이아웃이 언어를 정합니다. 스토리에서는 기본값(한국어)을 씁니다. */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  // React 19부터는 `<Context.Provider>` 대신 `<Context value=…>`로 바로 씁니다.
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

/** 지금 언어. `use`는 React 19의 API로, 컨텍스트(와 Promise)를 읽습니다. useContext와 달리 조건문 안에서도 부를 수 있습니다. */
export const useLocale = () => use(LocaleContext);

/** 지금 언어의 화면 문구 */
export const useMessages = () => MESSAGES[useLocale()];

/** 지금 언어에 맞는 주소를 만드는 함수를 돌려줍니다. 예: 영어판에서 path("/artifacts") → "/en/artifacts" */
export function useLocalePath() {
  const locale = useLocale();
  return (path: string) => localePath(locale, path);
}
