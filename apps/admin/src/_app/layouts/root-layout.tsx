// 관리 화면의 루트 레이아웃입니다. 글꼴과 전역 스타일, 알림(토스트)을 준비합니다.

import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { SkipLink } from "@rizer/ui/components/skip-link";
import { Toaster } from "@rizer/ui/components/sonner";

import "../styles/globals.css";
import "../styles/fonts.css";

// 글꼴은 저장소(../fonts, Google Fonts의 같은 파일, SIL OFL 1.1)에서 읽어 함께 내보내므로 빌드할 때도, 실행 중에도 바깥에 요청하지 않습니다.
// 영문·숫자는 Sofia Sans, 한글은 Nanum Myeongjo(둘 다 fonts.css의 unicode-range 조각)입니다. 라틴 조각만 next/font/local로 미리 받고(값은 글자 그대로 써야 합니다),
// 나머지 조각(라틴 확장·키릴·한글 등)과 대체 글꼴 지표, 글꼴 변수(rizer-admin-fonts 클래스)는 ../styles/fonts.css
// (scripts/fonts.mts가 만듦)에 있습니다. next/font/local의 변수(…-file)는 쓰지 않지만 클래스를 붙여 미리 받게 합니다.
const sans = localFont({
  src: "../fonts/sofia-sans/sofia-sans-1-1000-latin.woff2",
  weight: "1 1000",
  variable: "--font-sofia-file",
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "Sofia Sans" },
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  ],
});
// 숫자·코드용 고정폭 글꼴(Geist Mono)
const mono = localFont({
  src: "../fonts/geist-mono/geist-mono-100-900-latin.woff2",
  weight: "100 900",
  variable: "--font-geist-mono-file",
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "Geist Mono" },
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  ],
});

// 기본 제목과 설명. 관리 화면은 검색 엔진에 남기지 않습니다(robots).
export const metadata: Metadata = {
  title: { default: "Rizer Archive 관리", template: "%s · Rizer Archive 관리" },
  description: "전설 유물 아카이브의 유물·딥줌 이미지·주석을 관리합니다.",
  robots: { index: false, follow: false },
};

/** 루트 레이아웃. 본문 바로가기 링크와 알림 영역(Toaster)을 모든 화면에 둡니다. */
export function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${sans.variable} ${mono.variable} rizer-admin-fonts h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white text-[#1e1e1e]">
        <SkipLink />
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
