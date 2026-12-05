// 관리 화면 공개 API의 부하 측정(로컬 전용). 운영 DB에 부하를 주지 않도록 localhost가 아닌 주소는 거절한다.
//
//   pnpm --filter @rizer/admin load                      http://localhost:3180, 동시 20, 20초
//   pnpm --filter @rizer/admin load -- --url http://localhost:3000 --concurrency 50 --seconds 30
//
// 먼저 E2E 값으로 관리 화면을 띄운다(메모리 DB): pnpm check build 뒤 E2E 값을 넣고 pnpm --filter @rizer/admin start --port 3180.
// 공개 사이트의 서버처럼 Bearer 비밀값(REVALIDATE_SECRET, 기본은 E2E 값)을 보내 IP별 요청 제한(분당 120번)을 받지 않고 서버·DB 자체를 잰다.
const args = process.argv.slice(2);
const option = (name: string, fallback: string) => {
  const i = args.indexOf(`--${name}`);
  return (i >= 0 ? args[i + 1] : undefined) ?? fallback;
};
const base = new URL(option("url", "http://localhost:3180"));
const concurrency = Number(option("concurrency", "20"));
const seconds = Number(option("seconds", "20"));
const secret = process.env.REVALIDATE_SECRET ?? "e2e-revalidate-secret";

if (!["localhost", "127.0.0.1"].includes(base.hostname)) {
  console.error(`로컬 전용입니다. ${base.origin}은(는) 재지 않습니다(운영 DB 부하 금지).`);
  process.exit(2);
}

/** 실제 쓰임새에 가까운 요청들: 목록(첫 묶음·거르기·검색·영어판)과 상세 */
const PATHS = [
  "/api/public/artifacts?limit=24",
  "/api/public/artifacts?gallery=norse&limit=24",
  "/api/public/artifacts?q=%EA%B2%80&limit=24",
  "/api/public/artifacts?q=sword&locale=en&limit=24",
  "/api/public/artifacts/excalibur",
  "/api/public/artifacts/gram?locale=en",
];

const durations: number[] = [];
const statuses = new Map<string, number>();
const deadline = performance.now() + seconds * 1000;
let sent = 0;

async function worker() {
  while (performance.now() < deadline) {
    const target = new URL(PATHS[sent++ % PATHS.length] ?? "/", base);
    const started = performance.now();
    let status = "error";
    try {
      const response = await fetch(target, { headers: { authorization: `Bearer ${secret}` } });
      await response.arrayBuffer();
      status = String(response.status);
    } catch {
      // 연결 실패도 센다.
    }
    durations.push(performance.now() - started);
    statuses.set(status, (statuses.get(status) ?? 0) + 1);
  }
}

console.log(`${base.origin} 공개 API: 동시 ${concurrency}개, ${seconds}초`);
const began = performance.now();
await Promise.all(Array.from({ length: concurrency }, worker));
const elapsed = (performance.now() - began) / 1000;
durations.sort((a, b) => a - b);
const at = (p: number) => durations[Math.min(durations.length - 1, Math.floor(durations.length * p))] ?? 0;
console.log(`요청 ${durations.length}개, 초당 ${(durations.length / elapsed).toFixed(1)}개`);
console.log(
  `응답 시간 p50 ${at(0.5).toFixed(0)}ms · p95 ${at(0.95).toFixed(0)}ms · p99 ${at(0.99).toFixed(0)}ms · 최대 ${(durations.at(-1) ?? 0).toFixed(0)}ms`,
);
console.log(`상태: ${[...statuses].map(([s, n]) => `${s} ${n}`).join(", ")}`);
if ([...statuses.keys()].some((s) => s !== "200")) process.exitCode = 1;
