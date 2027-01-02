// 전시실(공개 사이트)의 Next.js 설정 파일입니다. 빌드할 때 한 번 읽히며, 여기서 정한 값이 서버·번들·응답 헤더의 동작을 결정합니다.
// 이 앱은 두 가지 방식으로 빌드됩니다.
//  - 서버 모드: 관리 화면의 공개 API를 읽는 Next.js 서버(Cache Components 사용)
//  - 정적 데모(NEXT_PUBLIC_DEMO=1): 서버 없이 out/ 폴더에 HTML로 내보내 Cloudflare Pages가 그대로 냅니다.

import { securityHeaders } from "@rizer/config/security-headers";
import type { NextConfig } from "next";

// 주소에서 "출처(origin)"만 꺼냅니다. 예: https://a.com/x/y → https://a.com
// 값이 없거나 http로 시작하지 않으면 빈 배열을 돌려줘, 아래에서 `...`로 펼쳤을 때 아무것도 더해지지 않게 합니다.
const origin = (url?: string) => (url?.startsWith("http") ? [new URL(url).origin] : []);

// 공개 API(어드민)와 딥줌 타일(R2 또는 개발 중에는 어드민의 /files)에서 데이터를 받습니다.
// 보안 헤더(CSP)는 "허용한 출처"에서만 이미지·요청을 받게 하므로, 받을 곳을 여기서 모아 둡니다.
const api = origin(process.env.NEXT_PUBLIC_ARCHIVE_API_URL);
// 큐레이터가 새로 올린 이미지는 스토리지(R2·Blob)에서 옵니다. 시드 타일은 이 사이트의 /tiles 정적 파일입니다.
// 시드 타일을 저장소 밖(R2 등)으로 옮기면 STATIC_TILES_URL에 그 주소를 둡니다(어드민과 같은 값).
const tiles = [
  ...origin(process.env.STORAGE_PUBLIC_URL),
  ...origin(process.env.STATIC_TILES_URL),
  ...(process.env.STORAGE_DRIVER === "blob" ? ["https://*.public.blob.vercel-storage.com"] : []),
];
// 모든 응답에 붙일 보안 헤더(CSP, X-Frame-Options 등)를 공용 패키지의 함수로 만듭니다.
// imgSrc는 이미지를 받아도 되는 출처, connectSrc는 fetch로 요청해도 되는 출처입니다.
const headers = securityHeaders({
  imgSrc: [...api, ...tiles],
  connectSrc: [...api, ...tiles],
});
// Storybook은 미리보기를 같은 출처의 iframe으로 띄우므로 /storybook 아래만 같은 출처 프레임을 허용합니다.
// map으로 헤더 목록을 훑으며 두 헤더만 값을 바꾼 "새 배열"을 만듭니다(원래 배열은 그대로 둡니다).
const storybookHeaders = headers.map((header) => {
  // 글꼴은 Storybook에서도 이 사이트가 함께 내보낸 파일(저장소의 글꼴)을 쓰므로 바깥 출처를 더하지 않습니다.
  if (header.key === "X-Frame-Options") return { ...header, value: "SAMEORIGIN" };
  if (header.key === "Content-Security-Policy")
    return {
      ...header,
      value: header.value.replace("frame-ancestors 'none'", "frame-ancestors 'self'"),
    };
  return header;
});

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1, scripts/build-static.mts): 서버 없이 out/에 내보내 Cloudflare Pages가 그대로 냅니다.
 * - 서버에서만 도는 모듈은 같은 이름의 `*.demo.ts(x)`(저장해 둔 사본을 읽음)를 먼저 고릅니다(resolveExtensions).
 * - 서버 전용 라우트(`route.server.ts`: 검색·캐시 비우기·초안 미리보기)는 서버 모드에서만 라우트로 칩니다(pageExtensions).
 * - 보안 헤더는 같은 값으로 빌드 스크립트가 out/_headers에 씁니다(정적 내보내기는 headers()를 쓰지 못합니다).
 * 값이 없으면 관리 화면 공개 API를 읽는 서버로 빌드합니다.
 */
const isDemo = process.env.NEXT_PUBLIC_DEMO === "1";
// import할 때 확장자를 생략하면 번들러가 이 순서대로 파일을 찾습니다. 데모는 앞에 `.demo.tsx`·`.demo.ts`를 끼워
// `./server`라고 써도 `server.demo.ts`가 먼저 골라지게 합니다.
const DEFAULT_EXTENSIONS = [".tsx", ".ts", ".jsx", ".js", ".mjs", ".json"];
const DEMO_EXTENSIONS = [".demo.tsx", ".demo.ts"];

/** 경로별 응답 헤더. 서버 모드는 아래 headers()가, 정적 데모는 빌드 스크립트가 out/_headers로 씁니다. */
export const headerRules = { site: headers, storybook: storybookHeaders };

const nextConfig: NextConfig = {
  // 조건에 따라 설정 조각을 골라 펼쳐 넣습니다(`...` 전개 문법). 데모와 서버 모드가 서로 다른 키를 씁니다.
  ...(isDemo
    ? {
        output: "export",
        turbopack: { resolveExtensions: [...DEMO_EXTENSIONS, ...DEFAULT_EXTENSIONS] },
        // 저장해 둔 사본의 시드 타일 주소(/tiles/…)를 타일 전용 사이트 주소로 바꿀 때 브라우저에서도 읽습니다.
        env: { STATIC_TILES_URL: process.env.STATIC_TILES_URL ?? "" },
      }
    : { pageExtensions: ["tsx", "ts", "jsx", "js", "server.ts"] }),
  // next dev가 AGENTS.md에 영어 에이전트 안내 블록을 넣지 않게 합니다. 같은 내용은 AGENTS.md에 한국어로 적었습니다.
  agentRules: false,
  // 응답의 `X-Powered-By: Next.js` 헤더를 뺍니다(어떤 서버인지 굳이 알리지 않습니다).
  poweredByHeader: false,
  // React Compiler를 켭니다. 컴포넌트의 계산 결과를 자동으로 기억해 주므로 useMemo·useCallback을 손으로 쓸 일이 거의 없습니다.
  reactCompiler: true,
  // Cache Components('use cache')는 서버 모드에서만 씁니다.
  // 정적 데모는 끕니다: 정적 내보내기의 라우트 핸들러(사이트맵·피드·공유 이미지)는 force-static이 필요한데 Cache Components와 함께 쓸 수 없습니다.
  cacheComponents: !isDemo,
  // Partial Prefetching(링크가 화면의 공통 껍데기만 미리 받음)을 켜면 카드 → 유물 화면 전환에서 불러오는 화면이 먼저 보입니다.
  // 지금처럼 캐시된 화면 전체를 미리 받습니다. Next 17에서 기본값이 되면 전환을 확인하며 옮깁니다.
  partialPrefetching: false,
  // styled-components용 컴파일러 변환을 켭니다(서버에서 그린 클래스 이름과 브라우저의 이름을 맞추고, 개발할 때만 디버깅용 이름을 붙입니다 — 운영 묶음에서는 용량만 차지합니다).
  compiler: { styledComponents: { displayName: process.env.NODE_ENV !== "production" } },
  // 경로 패턴마다 응답 헤더를 정합니다. 정적 데모는 서버가 없어 undefined로 두고 _headers 파일을 씁니다.
  headers: isDemo
    ? undefined
    : async () => [
        // `(?!storybook/)`는 "storybook/으로 시작하지 않는" 경로라는 뜻의 정규식(부정 전방 탐색)입니다.
        { source: "/((?!storybook/).*)", headers },
        { source: "/storybook/:path*", headers: storybookHeaders },
        // 시드 딥줌 타일: 경로에 버전이 들어 있어 내용이 바뀌지 않으므로 1년 동안 캐시합니다(immutable). 어드민의 주석 편집기도 읽습니다.
        {
          source: "/tiles/:path*",
          headers: [
            { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
            { key: "Access-Control-Allow-Origin", value: "*" },
            { key: "Cross-Origin-Resource-Policy", value: "cross-origin" },
          ],
        },
      ],
  // 디자인 시스템(Storybook)은 빌드할 때 public/storybook에 만듭니다. 정적 파일이라 폴더 주소로는 열리지 않아 index.html로 보냅니다.
  redirects: isDemo
    ? undefined
    : async () => [
        {
          source: "/storybook",
          destination: "/storybook/index.html",
          permanent: false,
        },
      ],
  // 사진은 타일 서버가 이미 알맞은 크기로 만들어 두었으므로 Next.js의 이미지 최적화 서버를 쓰지 않습니다.
  images: { unoptimized: true },
  // 공유 이미지가 읽는 한글 글꼴. process.cwd() 기준으로 읽으므로 서버리스 함수에 함께 담을 파일 목록에 직접 넣습니다.
  outputFileTracingIncludes: {
    "/artifacts/[slug]/opengraph-image": ["./assets/fonts/Pretendard-Bold.otf"],
  },
};

export default nextConfig;
