import type { Locale } from "@rizer/domain";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { type ReactNode, Suspense } from "react";

import { siteUrl } from "@/shared/config";
import { LocaleProvider, MESSAGES } from "@/shared/i18n";

import { SiteFooter } from "@/widgets/site-footer";

import { StoreProvider } from "../model/store-provider";
import { StyledRegistry } from "../styles/style-registry";
import { ClientChrome } from "./client-chrome";
import { SkipLink } from "./skip-link";

import "../styles/fonts.css";

// 유물 이름은 중세 필사본 같은 블랙레터(영문)와 붓맛이 있는 송명(한글), 해설은 나눔명조, 소장 번호는 나눔고딕코딩.
// 영어판 해설의 영문은 박물관 도록 같은 Cormorant Garamond(한글은 그대로 나눔명조로 이어진다).
// 글꼴은 모두 저장소의 Fontsource 패키지에서 읽어 함께 내보내므로 빌드할 때도, 방문할 때도 바깥에 요청하지 않는다(SIL OFL 1.1).
// - 한글 글꼴과 Cormorant Garamond는 글자 묶음별 조각 파일(unicode-range)이라 미리 받지 않고 화면에 쓰인 조각만 받는다:
//   ../styles/fonts.css(scripts/fonts.mts가 만듦). 글꼴 변수는 html의 rizer-fonts·rizer-fonts-en(영어판만) 클래스가 넣는다.
// - 첫 화면 제목의 블랙레터 라틴 조각 하나만 next/font/local로 미리 받는다(값은 글자 그대로 써야 한다).
const display = localFont({
  src: "../../../node_modules/@fontsource/unifrakturcook/files/unifrakturcook-latin-700-normal.woff2",
  weight: "700",
  // 대체 글꼴 지표와 글꼴 변수(--font-display-en)는 fonts.css가 예전 next/font/google 값 그대로 넣는다.
  // 이 변수는 쓰지 않지만 html에 클래스를 붙여 next/font가 이 글꼴을 미리 받게 한다.
  variable: "--font-display-en-file",
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "UnifrakturCook" },
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  ],
});

function metadataOf(locale: Locale): Metadata {
  const t = MESSAGES[locale].meta;
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: t.title, template: "%s · Rizer Archive" },
    description: t.description,
    openGraph: {
      siteName: "Rizer Archive",
      locale: t.ogLocale,
      type: "website",
    },
    alternates: {
      languages: { ko: "/", en: "/en" },
      // RSS 자동 발견: 피드 리더가 주소를 입력하지 않아도 이 사이트의 피드를 찾는다. 피드는 한국어다.
      types: { "application/rss+xml": [{ url: "/feed.xml", title: "Rizer Archive 유물·변경 소식 (RSS, 한국어)" }] },
    },
  };
}

export const metadata = metadataOf("ko");
export const metadataEn = metadataOf("en");

export const viewport: Viewport = {
  themeColor: "#050505",
  colorScheme: "dark",
};

/**
 * 그리기 전에 실행하는 작은 스크립트: 이번 탭에서 입장 화면을 지났는지, 움직임 설정이 무엇인지 html에 표시해
 * 첫 화면이 깜박이지 않게 한다. 저장소를 못 쓰면 조용히 넘어간다.
 */
const PRE_PAINT = `try{var d=document.documentElement;if(sessionStorage.getItem("rizer:gate")==="1")d.dataset.gate="seen";var m=localStorage.getItem("rizer:motion");var r=m==="reduce"||(m!=="full"&&matchMedia("(prefers-reduced-motion: reduce)").matches);d.dataset.motion=r?"reduce":"full"}catch(e){}`;

export function RootLayout({
  children,
  locale = "ko",
}: {
  children: ReactNode;
  locale?: Locale;
}) {
  return (
    <html
      lang={locale}
      className={`${display.variable} rizer-fonts${locale === "en" ? " rizer-fonts-en" : ""}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PRE_PAINT }} />
        <noscript>
          <style>{"[data-gate]{display:none!important}"}</style>
        </noscript>
      </head>
      <body>
        <StyledRegistry>
          <LocaleProvider locale={locale}>
            <StoreProvider>
              <SkipLink />
              <div id="page">
                {children}
                <SiteFooter
                  adminUrl={
                    process.env.NEXT_PUBLIC_ARCHIVE_API_URL
                      ? `${process.env.NEXT_PUBLIC_ARCHIVE_API_URL}/login`
                      : undefined
                  }
                />
              </div>
              <Suspense fallback={null}>
                <ClientChrome />
              </Suspense>
            </StoreProvider>
          </LocaleProvider>
        </StyledRegistry>
      </body>
    </html>
  );
}

export const RootLayoutEn = ({ children }: { children: ReactNode }) => (
  <RootLayout locale="en">{children}</RootLayout>
);
