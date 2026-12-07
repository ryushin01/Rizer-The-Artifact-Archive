// 모든 화면을 감싸는 루트 레이아웃입니다. <html>·<body>와 글꼴, 스타일, 스토어, 언어 정보를 여기서 한 번만 준비합니다.
// "use client"가 없으므로 서버 컴포넌트입니다. 서버에서만 실행되어 HTML을 만들고, 브라우저 번들에는 들어가지 않습니다.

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
// 영어판 해설의 영문은 박물관 도록 같은 Cormorant Garamond(한글은 그대로 나눔명조로 이어집니다).
// 글꼴은 모두 저장소(../fonts, Google Fonts의 같은 파일, SIL OFL 1.1)에서 읽어 함께 내보내므로 빌드할 때도, 방문할 때도 바깥에 요청하지 않습니다.
// - 한글 글꼴과 Cormorant Garamond는 글자 묶음별 조각 파일(unicode-range)이라 미리 받지 않고 화면에 쓰인 조각만 받습니다:
//   ../styles/fonts.css(scripts/fonts.mts가 만듦). 글꼴 변수는 html의 rizer-fonts·rizer-fonts-en(영어판만) 클래스가 넣습니다.
// - 첫 화면 제목의 블랙레터 라틴 조각 하나만 next/font/local로 미리 받습니다(값은 글자 그대로 써야 합니다. next/font는 빌드 때 이 호출을 글자 그대로 읽습니다).
const display = localFont({
  src: "../fonts/unifrakturcook/unifrakturcook-700-latin.woff2",
  weight: "700",
  // 대체 글꼴 지표와 글꼴 변수(--font-display-en)는 fonts.css가 예전 next/font/google 값 그대로 넣습니다.
  // 이 변수는 쓰지 않지만 html에 클래스를 붙여 next/font가 이 글꼴을 미리 받게(preload) 합니다.
  variable: "--font-display-en-file",
  adjustFontFallback: false,
  // @font-face에 직접 넣을 선언입니다. unicode-range는 "이 글자들이 화면에 있을 때만 이 파일을 쓴다"는 범위입니다.
  declarations: [
    { prop: "font-family", value: "UnifrakturCook" },
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  ],
});

/** 언어에 맞는 사이트 기본 메타데이터(<title>, 설명, 공유 정보)를 만듭니다. Next.js가 이 값으로 <head>를 채웁니다. */
function metadataOf(locale: Locale): Metadata {
  const t = MESSAGES[locale].meta;
  return {
    // 상대 주소("/feed.xml" 등)를 절대 주소로 바꿀 때의 기준입니다.
    metadataBase: new URL(siteUrl()),
    // 화면이 제목을 정하면 template의 %s 자리에 들어갑니다. 예: "엑스칼리버 · Rizer Archive". 정하지 않으면 default를 씁니다.
    title: { default: t.title, template: "%s · Rizer Archive" },
    description: t.description,
    openGraph: {
      siteName: "Rizer Archive",
      locale: t.ogLocale,
      type: "website",
    },
    // 같은 화면의 다른 언어판 주소입니다(검색 엔진의 hreflang).
    alternates: {
      languages: { ko: "/", en: "/en" },
      // RSS 자동 발견: 피드 리더가 주소를 입력하지 않아도 이 사이트의 피드를 찾습니다. 피드는 한국어입니다.
      types: { "application/rss+xml": [{ url: "/feed.xml", title: "Rizer Archive 유물·변경 소식 (RSS, 한국어)" }] },
    },
  };
}

export const metadata = metadataOf("ko");
export const metadataEn = metadataOf("en");

// 브라우저 주소창 등의 색(themeColor)과 색 구성(어두운 화면)을 알립니다.
export const viewport: Viewport = {
  themeColor: "#050505",
  colorScheme: "dark",
};

/**
 * 그리기 전에 실행하는 작은 스크립트: 이번 탭에서 입장 화면을 지났는지, 움직임 설정이 무엇인지 html에 표시해
 * 첫 화면이 깜박이지 않게 합니다. 저장소를 못 쓰면(사생활 보호 모드 등) try/catch로 조용히 넘어갑니다.
 * React가 화면을 잇기(하이드레이션) 전에 실행되어야 해서 글자열로 넣는 보통의 스크립트입니다.
 */
const PRE_PAINT = `try{var d=document.documentElement;if(sessionStorage.getItem("rizer:gate")==="1")d.dataset.gate="seen";var m=localStorage.getItem("rizer:motion");var r=m==="reduce"||(m!=="full"&&matchMedia("(prefers-reduced-motion: reduce)").matches);d.dataset.motion=r?"reduce":"full"}catch(e){}`;

/** 루트 레이아웃. children 자리에 각 화면이 들어옵니다. locale은 언어별 루트 레이아웃이 정합니다(기본 한국어). */
export function RootLayout({ children, locale = "ko" }: { children: ReactNode; locale?: Locale }) {
  return (
    // lang은 화면 낭독기가 어느 언어로 읽을지 정합니다. className에는 글꼴 변수를 넣는 클래스를 답니다.
    // suppressHydrationWarning: 위의 PRE_PAINT가 html에 data-속성을 붙여 서버 HTML과 달라지는 것을 경고하지 않게 합니다.
    <html lang={locale} className={`${display.variable} rizer-fonts${locale === "en" ? " rizer-fonts-en" : ""}`} suppressHydrationWarning>
      <head>
        {/* 글자열을 그대로 스크립트 내용으로 넣습니다. 우리가 직접 쓴 고정된 코드라 안전합니다. */}
        <script dangerouslySetInnerHTML={{ __html: PRE_PAINT }} />
        {/* 자바스크립트가 꺼져 있으면 입장 화면을 넘길 방법이 없으므로 아예 숨깁니다. */}
        <noscript>
          <style>{"[data-gate]{display:none!important}"}</style>
        </noscript>
      </head>
      <body>
        {/* 바깥에서 안으로: 스타일(테마) → 언어 → 스토어 순으로 감쌉니다. 안쪽 컴포넌트는 바깥 것을 모두 쓸 수 있습니다. */}
        <StyledRegistry>
          <LocaleProvider locale={locale}>
            <StoreProvider>
              {/* 본문 바로가기 링크. 키보드 사용자가 메뉴를 건너뛸 수 있게 문서의 맨 앞에 둡니다. */}
              <SkipLink />
              <div id="page">
                {children}
                {/* 바닥글은 서버의 환경 변수로 만든 관리 화면 주소를 props로 받습니다. 주소가 없으면 그 링크를 그리지 않습니다. */}
                <SiteFooter
                  adminUrl={process.env.NEXT_PUBLIC_ARCHIVE_API_URL ? `${process.env.NEXT_PUBLIC_ARCHIVE_API_URL}/login` : undefined}
                />
              </div>
              {/* ClientChrome은 usePathname을 읽습니다. Suspense로 감싸 두면 이 부분을 기다리느라 화면 전체가 멈추지 않습니다. */}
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

/** 영어판 루트 레이아웃(app/en/layout.tsx가 내보냅니다). */
export const RootLayoutEn = ({ children }: { children: ReactNode }) => <RootLayout locale="en">{children}</RootLayout>;
