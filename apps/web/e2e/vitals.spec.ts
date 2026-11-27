import { expect, type Page, test } from "@playwright/test";

import { skipGate } from "./helpers";

/**
 * 무거운 화면의 Web Vitals를 실제 브라우저(프로덕션 빌드)에서 잰다. Lighthouse CI(lighthouserc.json)와 같은 기준을 쓴다:
 * LCP 2.5초, CLS 0.1 이하. TBT에 가까운 값(긴 작업에서 50ms를 넘은 시간의 합)은 기록만 하고, 판정은 Lighthouse가 맡는다.
 * 다른 테스트와 함께 돌면 CPU를 나눠 써 값이 흔들리므로 perf 단계에서 워커 하나로 돌린다(pnpm check perf).
 */
type Vitals = { lcp: number; cls: number; blocking: number };

async function measure(page: Page): Promise<Vitals> {
  return page.evaluate(
    () =>
      new Promise<Vitals>((resolve) => {
        const result = { lcp: 0, cls: 0, blocking: 0 };
        const observe = (type: string, onEntry: (entry: PerformanceEntry) => void) =>
          new PerformanceObserver((list) => list.getEntries().forEach(onEntry)).observe({ type, buffered: true });
        observe("largest-contentful-paint", (entry) => {
          result.lcp = entry.startTime;
        });
        observe("layout-shift", (entry) => {
          // 사용자 입력 직후의 이동은 CLS에 넣지 않는다.
          if ("hadRecentInput" in entry && entry.hadRecentInput) return;
          if ("value" in entry && typeof entry.value === "number") result.cls += entry.value;
        });
        observe("longtask", (entry) => {
          result.blocking += Math.max(0, entry.duration - 50);
        });
        // 화면이 다 그려지고 첫 사진·딥줌 뷰어가 뜰 때까지 기다렸다가 모은다.
        setTimeout(() => resolve(result), 3000);
      }),
  );
}

const PAGES = [
  { name: "첫 화면", path: "/" },
  { name: "아카이브", path: "/artifacts" },
  { name: "유물 상세(딥줌)", path: "/artifacts/excalibur" },
  { name: "영어판 첫 화면", path: "/en" },
];

for (const { name, path } of PAGES) {
  test(`${name}(${path})의 LCP·CLS가 기준 안이다`, async ({ page }) => {
    await skipGate(page);
    await page.goto(path, { waitUntil: "load" });
    const vitals = await measure(page);
    test.info().annotations.push({
      type: "web-vitals",
      description: `LCP ${Math.round(vitals.lcp)}ms · CLS ${vitals.cls.toFixed(3)} · 긴 작업 ${Math.round(vitals.blocking)}ms`,
    });
    expect(vitals.lcp, "LCP(ms)").toBeGreaterThan(0);
    expect(vitals.lcp, "LCP(ms)").toBeLessThanOrEqual(2500);
    expect(vitals.cls, "CLS").toBeLessThanOrEqual(0.1);
  });
}
