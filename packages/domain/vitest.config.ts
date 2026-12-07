import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "lcov", "json-summary"],
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts"],
      // 1.6.6 때의 값(내림). 이보다 내려가면 실패한다. 테스트를 늘려 올라가면 이 숫자도 올린다.
      thresholds: { statements: 98, branches: 91, functions: 100, lines: 99 },
    },
  },
});
