/**
 * 공개 사이트의 정적 데모를 Cloudflare Pages용으로 만든다(서버 없이, 저장해 둔 사본으로 모든 화면을 미리 그림).
 *
 *   pnpm --filter @rizer/web build:static           # out/ (Pages 프로젝트 rizer-web-ryushin01)
 *   pnpm --filter @rizer/web build:static --tiles   # .tiles-out/ (Pages 프로젝트 rizer-tiles-ryushin01)
 *
 * - 사이트: Storybook(public/storybook)을 먼저 빌드하고 NEXT_PUBLIC_DEMO=1로 next build(정적 내보내기)를 돌린다.
 *   시드 타일(public/tiles, 약 1만 9천 개)은 Pages의 사이트당 파일 수 한도(2만 개)를 넘기므로 out/에서 빼고 타일 사이트에 둔다.
 *   next.config의 headers()와 같은 보안 헤더를 out/_headers에 쓴다(Storybook만 같은 출처 프레임 허용).
 * - 타일: public/tiles를 .tiles-out/tiles로 옮겨 담고, 1년 캐시·CORS 헤더를 붙인다(공개 사이트와 관리 화면이 함께 읽음).
 * 주소는 SITE_URL·STATIC_TILES_URL로 바꿀 수 있다(기본은 운영 주소).
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { pagesHeadersFile } from "@rizer/config/security-headers";

const WEB = path.join(import.meta.dirname, "..");
const OUT = path.join(WEB, "out");
const TILES_OUT = path.join(WEB, ".tiles-out");

process.env.SITE_URL ||= "https://rizer-web-ryushin01.pages.dev";
process.env.STATIC_TILES_URL ||= "https://rizer-tiles-ryushin01.pages.dev";

/** 시드 딥줌 타일: 경로에 버전이 들어 있어 내용이 바뀌지 않는다. 관리 화면의 주석 편집기도 읽는다. */
const TILE_HEADERS = [
  { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
  { key: "Access-Control-Allow-Origin", value: "*" },
  { key: "Cross-Origin-Resource-Policy", value: "cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
];

function run(command: string, args: string[], env: NodeJS.ProcessEnv = process.env) {
  const result = spawnSync(command, args, { cwd: WEB, env, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (process.argv.includes("--tiles")) {
  rmSync(TILES_OUT, { recursive: true, force: true });
  mkdirSync(TILES_OUT);
  cpSync(path.join(WEB, "public/tiles"), path.join(TILES_OUT, "tiles"), { recursive: true });
  writeFileSync(path.join(TILES_OUT, "_headers"), pagesHeadersFile([{ path: "/tiles/*", headers: TILE_HEADERS }]));
  console.log(`타일 사이트: ${TILES_OUT}`);
  process.exit(0);
}

run("pnpm", ["run", "build-storybook"]);
rmSync(OUT, { recursive: true, force: true });
run("pnpm", ["exec", "next", "build"], { ...process.env, NEXT_PUBLIC_DEMO: "1" });
rmSync(path.join(OUT, "tiles"), { recursive: true, force: true });

// next.config가 서버 모드에서 headers()로 붙이는 값과 같다(STATIC_TILES_URL이 CSP의 이미지·연결 허용 목록에 들어감).
const { headerRules } = await import("../next.config.ts");
const storybookDetach = headerRules.storybook.map((header) => header.key);
// 정적 내보내기는 공유 이미지를 확장자 없는 파일(opengraph-image-<해시>)로 쓴다. 해시는 언어마다 하나라 첫 유물에서 읽는다.
const ogImage = [{ key: "Content-Type", value: "image/png" }];
const ogRules = ["artifacts", "en/artifacts"].flatMap((dir) => {
  const first = readdirSync(path.join(OUT, dir), { withFileTypes: true }).find((entry) => entry.isDirectory());
  const file = first && readdirSync(path.join(OUT, dir, first.name)).find((name) => name.startsWith("opengraph-image"));
  if (!file) throw new Error(`${dir}의 공유 이미지를 찾지 못했습니다.`);
  return [{ path: `/${dir}/:slug/${file}`, headers: ogImage }];
});
writeFileSync(
  path.join(OUT, "_headers"),
  pagesHeadersFile([
    { path: "/*", headers: headerRules.site },
    { path: "/storybook/*", headers: headerRules.storybook, detach: storybookDetach },
    ...ogRules,
    { path: "/feed.xml", headers: [{ key: "Content-Type", value: "application/rss+xml; charset=utf-8" }] },
  ]),
);
if (!existsSync(path.join(OUT, "404.html"))) throw new Error("out/404.html이 없습니다.");
console.log(`정적 데모: ${OUT} (사이트 ${process.env.SITE_URL}, 타일 ${process.env.STATIC_TILES_URL})`);
