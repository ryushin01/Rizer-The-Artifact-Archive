import { defineConfig, devices } from "@playwright/test";

import {
  ADMIN_PORT,
  DB_DOWN_ADMIN_PORT,
  DB_DOWN_ADMIN_URL,
  DEAD_ADMIN_URL,
  DEAD_DATABASE_URL,
  E2E_ENV,
  OFFLINE_WEB_PORT,
  WEB_PORT,
} from "./e2e/env";

// CI와 pnpm check는 앞 단계의 빌드 결과를 그대로 쓴다(빌드 때 같은 E2E_ENV를 넣는다).
const buildThen = (dir: string, command: string) =>
  process.env.CI || process.env.E2E_PREBUILT ? `pnpm --dir ${dir} ${command}` : `pnpm --dir ${dir} build && pnpm --dir ${dir} ${command}`;

/** 시각 회귀는 언어·시간대를 고정해 날짜·숫자 표기가 기계마다 달라지지 않게 한다. */
const VISUAL = { locale: "ko-KR", timezoneId: "Asia/Seoul" };

/**
 * 공개 사이트와 어드민을 프로덕션 빌드로 함께 띄워 끝에서 끝까지 확인한다.
 * 어드민은 매번 새 메모리 DB에 시드(유물 전부, 계정)를 넣고 시작한다. 이미지는 apps/admin/.data/storage에 있어야 한다
 * (pnpm seed:images, CI는 --synthetic).
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // CI는 실패했을 때 올릴 HTML 보고서도 만든다(.github/workflows/ci.yml).
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  expect: {
    timeout: 10_000,
    // 시각 회귀(visual.spec.ts): 끝이 있는 애니메이션은 끝 상태로 보내고, 글꼴 안티에일리어싱 정도의 차이는 허용한다.
    toHaveScreenshot: { animations: "disabled", caret: "hide", maxDiffPixelRatio: 0.002, stylePath: "./e2e/visual.css" },
  },
  // 기준 이미지는 Linux에서만 만들고 비교하므로 운영체제 이름을 붙이지 않는다(visual.spec.ts가 다른 운영체제에서는 건너뜀).
  snapshotPathTemplate: "{testDir}/__screenshots__/{projectName}/{arg}{ext}",
  use: { baseURL: `http://localhost:${WEB_PORT}`, trace: "on-first-retry" },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      testIgnore: /mobile\.spec|readme\.screenshots|visual\.spec|vitals\.spec/,
    },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec/ },
    // 성능(pnpm check perf): 무거운 화면의 Web Vitals. 워커 하나로 돌린다.
    { name: "vitals", use: { ...devices["Desktop Chrome"] }, testMatch: /vitals\.spec/ },
    // 시각 회귀(pnpm check visual): Linux(CI Docker)에서만 기준 이미지와 비교한다.
    { name: "visual-desktop", use: { ...devices["Desktop Chrome"], ...VISUAL }, testMatch: /visual\.spec/ },
    { name: "visual-mobile", use: { ...devices["Pixel 7"], ...VISUAL }, testMatch: /visual\.spec/ },
    // README 화면 촬영(pnpm screenshots). 화면 파일을 덮어쓰므로 SCREENSHOTS=1일 때만 넣습니다.
    ...(process.env.SCREENSHOTS === '1'
      ? [{ name: "screenshots", use: { ...devices["Desktop Chrome"] }, testMatch: /readme\.screenshots\.ts/ }]
      : []),
  ],
  webServer: [
    {
      command: buildThen("../admin", `start --port ${ADMIN_PORT}`),
      url: `http://localhost:${ADMIN_PORT}/login`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: E2E_ENV,
    },
    {
      command: buildThen(".", `start --port ${WEB_PORT}`),
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: E2E_ENV,
    },
    // 같은 빌드를 관리 화면이 꺼진 상태로 하나 더 띄운다(offline.spec). 서버가 읽는 ARCHIVE_API_URL만 바꾼다.
    {
      command: `pnpm --dir . start --port ${OFFLINE_WEB_PORT}`,
      url: `http://localhost:${OFFLINE_WEB_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: { ...E2E_ENV, ARCHIVE_API_URL: DEAD_ADMIN_URL },
    },
    // 같은 관리 화면 빌드를 운영 DB(PostgreSQL)가 끊긴 상태로 하나 더 띄운다(offline.spec의 읽기 전용 데모 모드).
    {
      command: `pnpm --dir ../admin start --port ${DB_DOWN_ADMIN_PORT}`,
      url: `${DB_DOWN_ADMIN_URL}/login`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: { ...E2E_ENV, DATABASE_URL: DEAD_DATABASE_URL, NEXTAUTH_URL: DB_DOWN_ADMIN_URL },
    },
  ],
});
