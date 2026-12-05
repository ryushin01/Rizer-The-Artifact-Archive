// 각 앱·패키지의 커버리지 요약(coverage/coverage-summary.json, Vitest json-summary)을 표 하나로 모은다.
// CI에서는 $GITHUB_STEP_SUMMARY(작업 요약)에 쓰고, 로컬에서는 화면에 찍는다. pnpm check unit이 부른다.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(import.meta.dirname, "..");
const TARGETS = ["apps/web", "apps/admin", "packages/domain", "packages/storage", "packages/tiles"];
const METRICS = ["lines", "statements", "branches", "functions"] as const;

type Metric = { total: number; covered: number; pct: number | "Unknown" };
type Summary = { total: Record<(typeof METRICS)[number], Metric> };

const isSummary = (value: unknown): value is Summary =>
  typeof value === "object" && value !== null && "total" in value && typeof value.total === "object" && value.total !== null;

const pct = (m: Metric) => (typeof m.pct === "number" ? `${m.pct.toFixed(1)}%` : "-");

const rows: string[] = [];
for (const target of TARGETS) {
  const file = path.join(ROOT, target, "coverage/coverage-summary.json");
  if (!existsSync(file)) {
    rows.push(`| ${target} | 실행 안 함 | | | |`);
    continue;
  }
  const summary: unknown = JSON.parse(readFileSync(file, "utf8"));
  if (!isSummary(summary)) continue;
  rows.push(
    `| ${target} | ${METRICS.map((m) => `${pct(summary.total[m])} (${summary.total[m].covered}/${summary.total[m].total})`).join(" | ")} |`,
  );
}

const table = [
  "### 단위 테스트 커버리지",
  "",
  "| 대상 | 줄 | 문 | 분기 | 함수 |",
  "| --- | --- | --- | --- | --- |",
  ...rows,
  "",
  "기준: 로직 계층(`shared/lib`, `*/model`, `*/api`, 사가) 80% 이상, 전체는 1.5.3 값 아래로 내려가지 않음(각 `vitest.config`의 `thresholds`).",
  "",
].join("\n");

if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table);
console.log(table);
