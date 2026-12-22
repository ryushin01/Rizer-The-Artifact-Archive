import path from "node:path";

import type { StorybookConfig } from "@storybook/nextjs-vite";

/** 앱과 함께 배포하는 빌드(pnpm build-storybook, pnpm build)인지. 환경 변수 대신 스크립트 이름으로 판단해 Windows에서도 동작합니다. */
const inApp = process.env.npm_lifecycle_event === "build-storybook";

/** 전시실의 public 폴더. Storybook 빌드 결과(public/storybook)가 이 안에 생깁니다. */
const publicDir = path.resolve(import.meta.dirname, "../public");

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y", "@storybook/addon-vitest"],
  framework: { name: "@storybook/nextjs-vite", options: {} },
  core: { disableTelemetry: true },
  // 공개 사이트와 함께 배포할 때(pnpm build-storybook)는 public(딥줌 타일 약 95MB)을 복사하지 않는다.
  // 같은 주소에서 열리므로 /tiles 같은 정적 파일은 사이트의 것을 그대로 쓴다.
  // Storybook 11부터 Vite의 publicDir을 staticDirs 맨 앞에 넣어 직접 복사하고 viteFinal의 publicDir은 보지 않으므로,
  // 여기서 public을 빼야 한다(빼지 않으면 public을 그 안의 public/storybook으로 복사하려다 ERR_FS_CP_EINVAL로 빌드가 멈춤).
  staticDirs: (dirs = []) =>
    inApp ? dirs.filter((dir) => path.resolve(import.meta.dirname, "..", typeof dir === "string" ? dir : dir.from) !== publicDir) : dirs,
};

export default config;
