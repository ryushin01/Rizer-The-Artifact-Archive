// 두 앱이 함께 쓰는 보안 헤더. next.config의 headers()에서 쓴다.
//
// script-src에 'unsafe-inline'이 남는 이유: 인라인 스크립트를 막는 nonce 방식은 모든 페이지를 동적으로
// 렌더링해야 하고 Partial Prefetching과 함께 쓸 수 없다(Next.js CSP 문서). 그래서 외부 스크립트와
// 프레임 삽입, base·form 변조를 막는 데까지만 적용한다.

/**
 * @param {{ imgSrc?: string[]; connectSrc?: string[]; mediaSrc?: string[]; allowEval?: boolean }} [options]
 *   imgSrc: 'self' 외에 이미지를 불러올 곳(딥줌 타일 CDN 등), connectSrc: fetch로 부를 곳(공개 API), mediaSrc: 영상·소리
 *   allowEval: 운영에서도 'unsafe-eval'을 허용한다. 관리 화면의 주석 편집기(Annotorious)가 자기 번들에 넣은
 *   PixiJS가 eval로 셰이더 코드를 만들기 때문이다(외부 패치 @pixi/unsafe-eval이 닿지 않는다). 공개 사이트는 쓰지 않는다.
 */
export function securityHeaders({ imgSrc = [], connectSrc = [], mediaSrc = [], allowEval = false } = {}) {
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev || allowEval ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${["'self'", "data:", "blob:", ...imgSrc].join(" ")}`,
    "font-src 'self' data:",
    `connect-src ${["'self'", ...connectSrc, ...imgSrc].join(" ")}${dev ? " ws:" : ""}`,
    `media-src ${["'self'", "blob:", ...mediaSrc].join(" ")}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    // 브라우저는 HTTPS 응답에서만 따른다. 같은 도메인의 다른 서비스에 영향이 없도록 하위 도메인은 넣지 않는다.
    { key: "Strict-Transport-Security", value: "max-age=31536000" },
  ];
}

/**
 * Cloudflare Pages의 `_headers` 파일 내용(정적 데모). next.config의 headers()와 같은 값을 경로 규칙마다 적는다.
 * 여러 규칙이 함께 맞으면 Pages가 헤더를 모두 붙이므로, 앞 규칙의 값을 바꿀 때는 detach로 먼저 뗀다(`! 이름`).
 * @param {{ path: string; headers: { key: string; value: string }[]; detach?: string[] }[]} rules
 */
export function pagesHeadersFile(rules) {
  return `${rules
    .map(({ path, headers, detach = [] }) =>
      [path, ...detach.map((key) => `  ! ${key}`), ...headers.map(({ key, value }) => `  ${key}: ${value}`)].join("\n"),
    )
    .join("\n\n")}\n`;
}
