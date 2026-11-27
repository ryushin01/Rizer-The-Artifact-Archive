import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "lcov", "json-summary"],
      include: ["src/**/*.{ts,tsx}"],
      // 스토리·테스트용 고정 데이터(fixtures)는 로직이 아니라 뺀다.
      exclude: ["src/**/*.stories.tsx", "src/**/*.test.{ts,tsx}", "src/app/**", "src/**/index.ts", "src/**/model/fixtures.ts"],
      thresholds: {
        // 전체: 1.5.3 때의 값(내림). 이보다 내려가면 실패한다. 화면 컴포넌트는 스토리 테스트·E2E가 맡아 단위 커버리지는 낮다.
        statements: 33,
        branches: 40,
        functions: 21,
        lines: 33,
        // 로직 계층(공용 도구·상태·사가·API)은 80% 아래로 내려가면 실패한다.
        "src/{shared/lib,**/model,**/api}/**": { lines: 80, statements: 80, branches: 80, functions: 80 },
      },
    },
    projects: [
      // 단위 테스트: 슬라이스·사가·순수 함수·작은 컴포넌트 (pnpm test)
      {
        plugins: [react()],
        resolve: { tsconfigPaths: true },
        test: {
          name: "unit",
          environment: "jsdom",
          setupFiles: ["./vitest.setup.ts"],
          include: ["src/**/*.test.{ts,tsx}"],
          restoreMocks: true,
        },
      },
      // 스토리 테스트: 모든 스토리를 실제 Chromium에서 그리고 접근성(axe)을 검사한다 (pnpm test:storybook)
      {
        plugins: [storybookTest({ configDir: ".storybook" })],
        test: {
          name: "storybook",
          browser: { enabled: true, headless: true, provider: playwright(), instances: [{ browser: "chromium" }] },
        },
      },
    ],
  },
});
