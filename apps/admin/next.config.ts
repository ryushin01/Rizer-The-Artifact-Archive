// 관리 화면(큐레이터 어드민)의 Next.js 설정 파일입니다. 전시실과 같은 틀이고, 다른 점만 적습니다.
//  - 서버 모드: DB(PGlite·Neon)와 로그인(NextAuth)이 있는 서버
//  - 정적 데모(NEXT_PUBLIC_DEMO=1): 서버 없이 시드 데이터로 모든 화면을 빌드 때 그려 out/에 내보냅니다.

import { securityHeaders } from "@rizer/config/security-headers";
import type { NextConfig } from "next";

// 주소에서 출처(https://도메인)만 꺼냅니다. 값이 없으면 빈 배열이라 펼쳐도 아무것도 더해지지 않습니다.
const origin = (url?: string) => (url?.startsWith("http") ? [new URL(url).origin] : []);

// 타일은 스토리지 공개 도메인(R2·Blob, 개발은 /files)과, 시드 타일은 공개 사이트의 정적 파일에서 옵니다.
const tileOrigins = [
  ...origin(process.env.STORAGE_PUBLIC_URL),
  ...origin(process.env.STATIC_TILES_URL || process.env.WEB_URL),
  // Blob 공개 주소는 토큰에서 정해지므로 도메인 전체를 허용합니다.
  ...(process.env.STORAGE_DRIVER === "blob" ? ["https://*.public.blob.vercel-storage.com"] : []),
];
// 운영 스토리지에는 브라우저가 서명된 주소로 원본을 직접 올립니다(R2 엔드포인트 또는 Vercel Blob API).
const uploadOrigins = [...origin(process.env.S3_ENDPOINT), ...(process.env.STORAGE_DRIVER === "blob" ? ["https://vercel.com"] : [])];

// 주석 편집기의 PixiJS(Annotorious 번들 안)가 eval을 씁니다. 관리 화면에만 허용합니다(security-headers.mjs 참고).
const headers = securityHeaders({ imgSrc: tileOrigins, connectSrc: uploadOrigins, allowEval: true });

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1, scripts/build-static.mts): 서버 없이 out/에 내보내 Cloudflare Pages가 그대로 냅니다.
 * - 화면은 빌드 때 메모리 PGlite의 시드로 게스트가 보는 대로 그립니다(db/server.demo.ts). 로그인은 브라우저 안의 게스트 세션.
 * - 서버 액션·DB·세션 모듈은 같은 이름의 `*.demo.ts(x)`를 먼저 고릅니다(resolveExtensions).
 * - 서버 전용 라우트(`route.server.ts`: 공개 API·NextAuth·업로드·파일)는 서버 모드에서만 라우트로 칩니다(pageExtensions).
 * - 보안 헤더는 같은 값으로 빌드 스크립트가 out/_headers에 씁니다.
 * 값이 없으면 DB·NextAuth 서버로 빌드합니다.
 */
const isDemo = process.env.NEXT_PUBLIC_DEMO === "1";
const DEFAULT_EXTENSIONS = [".tsx", ".ts", ".jsx", ".js", ".mjs", ".json"];
const DEMO_EXTENSIONS = [".demo.tsx", ".demo.ts"];

/** 모든 경로의 응답 헤더. 서버 모드는 headers()가, 정적 데모는 빌드 스크립트가 out/_headers로 씁니다. */
export const siteHeaders = headers;

const nextConfig: NextConfig = {
  ...(isDemo
    ? { output: "export", turbopack: { resolveExtensions: [...DEMO_EXTENSIONS, ...DEFAULT_EXTENSIONS] } }
    : { pageExtensions: ["tsx", "ts", "jsx", "js", "server.ts"] }),
  // next dev가 AGENTS.md에 영어 에이전트 안내 블록을 넣지 않게 합니다. 같은 내용은 AGENTS.md에 한국어로 적었습니다.
  agentRules: false,
  poweredByHeader: false,
  reactCompiler: true,
  // 정적 데모는 끕니다: 모든 화면을 빌드 때 끝까지 그려야 하는데(정적 내보내기), Cache Components는 DB 조회를 요청 때로 미룹니다.
  cacheComponents: !isDemo,
  // 링크가 캐시된 화면 전체를 미리 받습니다(공개 사이트와 같은 선택, Next 17에서 기본값이 되면 함께 옮깁니다).
  partialPrefetching: false,
  // PGlite는 자기 WASM·데이터 파일을, sharp는 네이티브 모듈을 패키지 폴더에서 읽으므로 번들하지 않고 node_modules에서 그대로 불러옵니다.
  serverExternalPackages: ["@electric-sql/pglite", "sharp"],
  experimental: {
    // forbidden()·unauthorized() 같은 인증 중단 API를 쓸 수 있게 합니다.
    authInterrupts: true,
    // 원본 이미지 업로드(로컬 스토리지)는 서버 액션이 아니라 Route Handler로 받지만, 폼 여유를 둡니다.
    serverActions: { bodySizeLimit: "2mb" },
  },
  headers: isDemo
    ? undefined
    : async () => [
        { source: "/(.*)", headers },
        {
          // 공개 API는 공개 사이트가 브라우저에서도 부릅니다(검색·필터). 다른 출처에서 읽을 수 있게 CORS 헤더를 붙입니다.
          source: "/api/public/:path*",
          headers: [
            { key: "Access-Control-Allow-Origin", value: "*" },
            { key: "Access-Control-Allow-Methods", value: "GET, OPTIONS" },
          ],
        },
        {
          // 로컬 스토리지의 타일·미리보기는 경로에 버전이 들어 있어 내용이 바뀌지 않습니다(1년 캐시).
          source: "/files/:path*",
          headers: [
            { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
            { key: "Access-Control-Allow-Origin", value: "*" },
            { key: "Cross-Origin-Resource-Policy", value: "cross-origin" },
          ],
        },
      ],
};

export default nextConfig;
