/**
 * 관리 화면의 정적 데모를 Cloudflare Pages용으로 만든다(pnpm --filter @rizer/admin build:static → out/).
 * 서버 없이 빌드 때 메모리 PGlite의 시드로 모든 화면을 게스트가 보는 대로 그리고(db/server.demo.ts),
 * 로그인은 브라우저 안의 게스트 세션으로 한다(shared/auth/client.demo.ts). 저장·삭제·업로드는 게스트처럼 거절된다.
 * next.config의 headers()와 같은 보안 헤더를 out/_headers에 쓴다.
 * 주소는 WEB_URL(공개 사이트)·STATIC_TILES_URL(시드 타일 사이트)로 바꿀 수 있다(기본은 운영 주소).
 */
import { spawnSync } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { pagesHeadersFile } from "@rizer/config/security-headers";

const ADMIN = path.join(import.meta.dirname, "..");
const OUT = path.join(ADMIN, "out");

process.env.WEB_URL ||= "https://rizer-web-ryushin01.pages.dev";
process.env.STATIC_TILES_URL ||= "https://rizer-tiles-ryushin01.pages.dev";

rmSync(OUT, { recursive: true, force: true });
const build = spawnSync("pnpm", ["exec", "next", "build"], {
  cwd: ADMIN,
  env: { ...process.env, NEXT_PUBLIC_DEMO: "1" },
  stdio: "inherit",
});
if (build.status !== 0) process.exit(build.status ?? 1);

// next.config가 서버 모드에서 headers()로 붙이는 값과 같다(STATIC_TILES_URL이 CSP의 이미지·연결 허용 목록에 들어감).
const { siteHeaders } = await import("../next.config.ts");
writeFileSync(path.join(OUT, "_headers"), pagesHeadersFile([{ path: "/*", headers: siteHeaders }]));
if (!existsSync(path.join(OUT, "404.html"))) throw new Error("out/404.html이 없습니다.");
console.log(`정적 데모: ${OUT} (공개 사이트 ${process.env.WEB_URL}, 타일 ${process.env.STATIC_TILES_URL})`);
