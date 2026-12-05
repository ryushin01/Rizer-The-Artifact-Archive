import { securityHeaders } from "@rizer/config/security-headers";
import type { NextConfig } from "next";

const origin = (url?: string) => (url?.startsWith("http") ? [new URL(url).origin] : []);

// 공개 API(어드민)와 딥줌 타일(R2 또는 개발 중에는 어드민의 /files)에서 데이터를 받는다.
const api = origin(process.env.NEXT_PUBLIC_ARCHIVE_API_URL);
// 큐레이터가 새로 올린 이미지는 스토리지(R2·Blob)에서 온다. 시드 타일은 이 사이트의 /tiles 정적 파일이다.
// 시드 타일을 저장소 밖(R2 등)으로 옮기면 STATIC_TILES_URL에 그 주소를 둔다(어드민과 같은 값).
const tiles = [
  ...origin(process.env.STORAGE_PUBLIC_URL),
  ...origin(process.env.STATIC_TILES_URL),
  ...(process.env.STORAGE_DRIVER === "blob" ? ["https://*.public.blob.vercel-storage.com"] : []),
];
const headers = securityHeaders({
  imgSrc: [...api, ...tiles],
  connectSrc: [...api, ...tiles],
});
// Storybook은 미리보기를 같은 출처의 iframe으로 띄우므로 /storybook 아래만 같은 출처 프레임을 허용한다.
const storybookHeaders = headers.map((header) => {
  if (header.key === "X-Frame-Options") return { ...header, value: "SAMEORIGIN" };
  if (header.key === "Content-Security-Policy")
    // 글꼴은 Storybook에서도 이 사이트가 함께 내보낸 파일(저장소의 글꼴)을 쓰므로 바깥 출처를 더하지 않는다.
    return {
      ...header,
      value: header.value.replace("frame-ancestors 'none'", "frame-ancestors 'self'"),
    };
  return header;
});

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1, scripts/build-static.mts): 서버 없이 out/에 내보내 Cloudflare Pages가 그대로 낸다.
 * - 서버에서만 도는 모듈은 같은 이름의 `*.demo.ts(x)`(저장해 둔 사본을 읽음)를 먼저 고른다(resolveExtensions).
 * - 서버 전용 라우트(`route.server.ts`: 검색·캐시 비우기·초안 미리보기)는 서버 모드에서만 라우트로 친다(pageExtensions).
 * - 보안 헤더는 같은 값으로 빌드 스크립트가 out/_headers에 쓴다(정적 내보내기는 headers()를 쓰지 못한다).
 * 값이 없으면 지금까지처럼 관리 화면 공개 API를 읽는 서버로 빌드한다.
 */
const isDemo = process.env.NEXT_PUBLIC_DEMO === "1";
const DEFAULT_EXTENSIONS = [".tsx", ".ts", ".jsx", ".js", ".mjs", ".json"];
const DEMO_EXTENSIONS = [".demo.tsx", ".demo.ts"];

/** 경로별 응답 헤더. 서버 모드는 headers()가, 정적 데모는 빌드 스크립트가 out/_headers로 쓴다. */
export const headerRules = { site: headers, storybook: storybookHeaders };

const nextConfig: NextConfig = {
  ...(isDemo
    ? {
        output: "export",
        turbopack: { resolveExtensions: [...DEMO_EXTENSIONS, ...DEFAULT_EXTENSIONS] },
        // 저장해 둔 사본의 시드 타일 주소(/tiles/…)를 타일 전용 사이트 주소로 바꿀 때 브라우저에서도 읽는다.
        env: { STATIC_TILES_URL: process.env.STATIC_TILES_URL ?? "" },
      }
    : { pageExtensions: ["tsx", "ts", "jsx", "js", "server.ts"] }),
  // next dev가 AGENTS.md에 영어 에이전트 안내 블록을 넣지 않게 합니다. 같은 내용은 AGENTS.md에 한국어로 적었습니다.
  agentRules: false,
  poweredByHeader: false,
  reactCompiler: true,
  // 정적 데모는 끈다: 정적 내보내기의 라우트 핸들러(사이트맵·피드·공유 이미지)는 force-static이 필요한데 Cache Components와 함께 쓸 수 없다.
  cacheComponents: !isDemo,
  // Partial Prefetching(링크가 화면의 공통 껍데기만 미리 받음)을 켜면 카드 → 유물 화면 전환에서 불러오는 화면이 먼저 보인다.
  // 지금처럼 캐시된 화면 전체를 미리 받는다. Next 17에서 기본값이 되면 전환을 확인하며 옮긴다.
  partialPrefetching: false,
  compiler: { styledComponents: true },
  headers: isDemo
    ? undefined
    : async () => [
        { source: "/((?!storybook/).*)", headers },
        { source: "/storybook/:path*", headers: storybookHeaders },
        // 시드 딥줌 타일: 경로에 버전이 들어 있어 내용이 바뀌지 않는다. 어드민의 주석 편집기도 읽는다.
        {
          source: "/tiles/:path*",
          headers: [
            { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
            { key: "Access-Control-Allow-Origin", value: "*" },
            { key: "Cross-Origin-Resource-Policy", value: "cross-origin" },
          ],
        },
      ],
  // 디자인 시스템(Storybook)은 빌드할 때 public/storybook에 만든다. 정적 파일이라 폴더 주소로는 열리지 않아 index.html로 보낸다.
  redirects: isDemo
    ? undefined
    : async () => [
        {
          source: "/storybook",
          destination: "/storybook/index.html",
          permanent: false,
        },
      ],
  images: { unoptimized: true },
  // 공유 이미지가 읽는 한글 글꼴. process.cwd() 기준으로 읽으므로 추적 목록에 직접 넣는다.
  outputFileTracingIncludes: {
    "/artifacts/[slug]/opengraph-image": ["./assets/fonts/Pretendard-Bold.otf"],
  },
};

export default nextConfig;
