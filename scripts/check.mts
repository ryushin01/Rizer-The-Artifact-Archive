// CI(.github/workflows/ci.yml)와 같은 검사를 로컬에서 한 번에 돌린다. CI도 작업마다 이 스크립트의 단계를 부른다.
//
//   pnpm check                      모든 단계를 차례로(static → unit → storybook → seed → offline → build → e2e → perf → visual)
//   pnpm check static unit          고른 단계만
//
//   CHECK_AFFECTED=1   static·unit·storybook을 바뀐 패키지만 돌린다(Turborepo --affected, CI의 PR)
//   E2E_SHARD=1/2      E2E를 나눠 돌린다(CI의 샤딩)
//   VISUAL_UPDATE=1    시각 회귀 기준 이미지를 새로 찍는다(Linux에서만)
//
// build·e2e·perf·visual은 E2E 값(apps/web/e2e/env.ts의 E2E_ENV: 메모리 DB, 시드, 개발용 비밀값)으로 돈다.
// 공개 사이트는 NEXT_PUBLIC_ 값을 빌드 때 넣으므로 build 단계부터 같은 값을 쓴다. 이미 있는 환경 변수는 덮어쓰지 않는다.
import { spawnSync } from "node:child_process";
import path from "node:path";

import { E2E_ENV } from "../apps/web/e2e/env.ts";

type Step = { name: string; command: string[]; e2eEnv?: boolean };

const affected = process.env.CHECK_AFFECTED === "1" ? ["--affected"] : [];
const shard = process.env.E2E_SHARD ? [`--shard=${process.env.E2E_SHARD}`] : [];
// 시각 회귀 기준 이미지를 새로 찍는다(CI를 손으로 돌릴 때 update-visual, 결과물 visual-baseline을 받아 커밋).
const updateVisual = process.env.VISUAL_UPDATE === "1" ? ["--update-snapshots=all"] : [];

const STAGES: Record<string, Step[]> = {
  static: [
    // 운영 의존성의 높음 이상 취약점만 막는다. 개발 도구는 Dependabot으로 관리한다.
    { name: "의존성 취약점", command: ["pnpm", "audit", "--prod", "--audit-level", "high"] },
    { name: "서식(Prettier)", command: ["pnpm", "format:check"] },
    { name: "스타일 린트(Stylelint)", command: ["pnpm", "lint:css"] },
    { name: "타입 검사·린트", command: ["pnpm", "exec", "turbo", "run", "typecheck", "lint", ...affected] },
  ],
  unit: [
    { name: "단위 테스트·커버리지", command: ["pnpm", "exec", "turbo", "run", "test:coverage", ...affected] },
    { name: "커버리지 표", command: ["node", "scripts/coverage-summary.mts"] },
  ],
  // 모든 스토리를 Chromium에서 그리고 접근성(axe, 위반이면 실패)을 검사한다.
  storybook: [{ name: "스토리 테스트", command: ["pnpm", "exec", "turbo", "run", "test:storybook", ...affected] }],
  // E2E용 딥줌 이미지: 네트워크 없이 무늬 이미지를 만들어 타일로 자른다. 이미 만든 유물은 건너뛴다(CI는 결과를 캐시).
  seed: [
    { name: "합성 시드 이미지", command: ["pnpm", "--filter", "@rizer/admin", "seed:images", "--synthetic", "--missing"], e2eEnv: true },
  ],
  // 인터넷 없이 빌드되는지: 바깥 연결을 운영체제 수준에서 막고 다시 빌드한다(scripts/offline-build.mts).
  // 결과가 Turborepo 캐시에 남아 바로 뒤 build 단계는 그것을 그대로 쓴다.
  offline: [
    {
      name: "오프라인 빌드",
      command: ["node", "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "scripts/offline-build.mts"],
      e2eEnv: true,
    },
  ],
  build: [{ name: "빌드", command: ["pnpm", "exec", "turbo", "run", "build"], e2eEnv: true }],
  e2e: [{ name: "E2E", command: ["pnpm", "--filter", "@rizer/web", "e2e", ...shard], e2eEnv: true }],
  perf: [
    { name: "번들 크기(size-limit)", command: ["pnpm", "--filter", "@rizer/web", "size"] },
    // Lighthouse가 띄운 서버와 겹치지 않게 Web Vitals를 먼저 잰다.
    { name: "Web Vitals", command: ["pnpm", "--filter", "@rizer/web", "e2e:vitals"], e2eEnv: true },
    { name: "Lighthouse CI", command: ["pnpm", "--filter", "@rizer/web", "lhci"], e2eEnv: true },
  ],
  visual: [{ name: "시각 회귀", command: ["pnpm", "--filter", "@rizer/web", "visual", ...updateVisual], e2eEnv: true }],
};
const ORDER = Object.keys(STAGES);

const asked = process.argv.slice(2);
const unknown = asked.filter((stage) => !ORDER.includes(stage));
if (unknown.length) {
  console.error(`모르는 단계: ${unknown.join(", ")}. 단계: ${ORDER.join(", ")}`);
  process.exit(2);
}
const stages = asked.length ? ORDER.filter((stage) => asked.includes(stage)) : ORDER;

// 시각 회귀 기준 이미지는 Linux(CI Docker)에서 만든 것이라 다른 운영체제에서는 건너뛴다(visual.spec.ts도 건너뜀).
if (stages.includes("visual") && process.platform !== "linux") {
  console.log("· 시각 회귀는 Linux(CI)에서만 비교합니다. 로컬에서는 docs/DEVELOPMENT.md의 Docker 명령으로 돌립니다.");
}

const ROOT = path.join(import.meta.dirname, "..");
const timings: { stage: string; step: string; seconds: number; ok: boolean }[] = [];

for (const stage of stages) {
  if (stage === "visual" && process.platform !== "linux") continue;
  for (const step of STAGES[stage] ?? []) {
    console.log(`\n▶ [${stage}] ${step.name}: ${step.command.join(" ")}`);
    const started = performance.now();
    // E2E 단계는 앞의 build 단계 결과를 쓴다(playwright.config.ts의 E2E_PREBUILT).
    const env = step.e2eEnv ? { ...E2E_ENV, E2E_PREBUILT: "1", ...process.env } : process.env;
    const [command = "pnpm", ...args] = step.command;
    const result = spawnSync(command, args, { cwd: ROOT, env, stdio: "inherit" });
    const ok = result.status === 0;
    timings.push({ stage, step: step.name, seconds: (performance.now() - started) / 1000, ok });
    if (!ok) {
      report();
      console.error(`\n✗ [${stage}] ${step.name} 실패`);
      process.exit(result.status ?? 1);
    }
  }
}
report();
console.log("\n✓ 모든 검사를 통과했습니다.");

function report() {
  console.log("\n단계별 시간");
  for (const t of timings) console.log(`  ${t.ok ? "✓" : "✗"} ${t.stage.padEnd(9)} ${t.step.padEnd(22)} ${t.seconds.toFixed(1)}초`);
}
