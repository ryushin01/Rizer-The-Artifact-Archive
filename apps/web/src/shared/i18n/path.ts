// 언어와 주소를 다루는 순수 함수들입니다(React와 상관없어 서버·브라우저·테스트 어디서나 씁니다).

import type { Locale } from "@rizer/domain";

/** 한국어는 그대로, 영어는 /en을 앞에 붙입니다. "/"와 "/#섹션"도 올바른 주소로 만듭니다("/en/"가 아니라 "/en", "/en#섹션"). */
export function localePath(locale: Locale, path: string): string {
  if (locale === "ko") return path;
  if (path === "/") return "/en";
  if (path.startsWith("/#")) return `/en${path.slice(1)}`;
  return `/en${path}`;
}

/** 주소에서 언어 접두사를 뗍니다. "/en" → "/", "/en/artifacts" → "/artifacts". "/encyclopedia"처럼 en으로 시작할 뿐인 주소는 그대로 둡니다. */
export const stripLocale = (pathname: string) => (pathname === "/en" ? "/" : pathname.startsWith("/en/") ? pathname.slice(3) : pathname);

/** 다른 언어판의 같은 화면 주소(언어 바꾸기 링크) */
export const otherLocalePath = (locale: Locale, pathname: string) => localePath(locale === "ko" ? "en" : "ko", stripLocale(pathname));

/** 첫 기록 연도 표시. 기원전은 음수로 저장되어 있어 부호를 떼고 "기원전"·"BCE"를 붙입니다. */
export function yearLabel(year: number, locale: Locale): string {
  if (locale === "en") return year < 0 ? `c. ${-year} BCE` : String(year);
  return year < 0 ? `기원전 ${-year}년경` : `${year}년`;
}
