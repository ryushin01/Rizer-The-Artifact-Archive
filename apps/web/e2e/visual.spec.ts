import { expect, type Page, test } from "@playwright/test";

import { ADMIN_URL } from "./env";
import { skipGate } from "./helpers";

/**
 * 시각 회귀: 주요 화면(데스크톱·모바일)과 Storybook 스토리를 기준 이미지와 비교한다.
 * - 기준 이미지는 Linux(CI의 Playwright 공식 Docker 이미지)에서 만든 것만 쓴다. 글꼴 렌더링이 운영체제마다 달라 macOS 등에서는 건너뛴다.
 *   기준을 다시 만들 때는 CI의 visual 작업 결과물(실패 때 올라가는 visual-actual)이나 docs/DEVELOPMENT.md의 Docker 명령을 쓴다.
 * - 움직임: 사이트의 움직임 끄기(localStorage)와 prefers-reduced-motion으로 화면 전환(View Transitions)·첫 화면 슬라이드·스크롤 연출을 멈추고,
 *   남은 CSS 애니메이션은 toHaveScreenshot의 animations: "disabled"가 끝 상태로 보낸다. 딥줌 타일은 visual.css로 가린다.
 * - 시각: 관리 화면의 시계·요일이 바뀌지 않게 브라우저 시계를 고정한다.
 */
test.skip(process.platform !== "linux", "시각 회귀 기준 이미지는 Linux(CI Docker)에서만 비교한다");

const NOW = new Date("2026-11-27T10:00:00+09:00");

/** 글꼴과 화면 안의 사진을 다 받은 뒤에 찍는다(화면 밖의 lazy 사진은 받지 않으므로 기다리지 않는다). */
async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    await document.fonts.ready;
    const pending = [...document.images].filter((img) => !img.complete && img.getBoundingClientRect().top < window.innerHeight);
    const loaded = pending.map(
      (img) =>
        new Promise((resolve) => {
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
        }),
    );
    await Promise.race([Promise.all(loaded), new Promise((resolve) => setTimeout(resolve, 5000))]);
  });
}

/** Storybook index.json에서 스토리 id만 고른다(문서 페이지 제외). */
function storyIds(index: unknown): string[] {
  if (typeof index !== "object" || index === null || !("entries" in index)) return [];
  const { entries } = index;
  if (typeof entries !== "object" || entries === null) return [];
  return Object.entries(entries).flatMap(([id, entry]: [string, unknown]) =>
    typeof entry === "object" && entry !== null && "type" in entry && entry.type === "story" ? [id] : [],
  );
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("rizer:motion", "reduce"));
  await skipGate(page);
});

const WEB_PAGES = [
  { name: "home", path: "/", ready: (page: Page) => expect(page.getByRole("heading", { level: 1 })).toBeVisible() },
  {
    name: "archive",
    path: "/artifacts",
    ready: (page: Page) => expect(page.getByRole("list", { name: "검색 결과" }).getByRole("listitem")).toHaveCount(24),
  },
  {
    name: "artifact",
    path: "/artifacts/excalibur",
    ready: (page: Page) => expect(page.getByRole("heading", { level: 1, name: "엑스칼리버" })).toBeVisible(),
  },
  { name: "home-en", path: "/en", ready: (page: Page) => expect(page.getByRole("heading", { level: 1 })).toBeVisible() },
  {
    name: "not-found",
    path: "/no-such-page",
    ready: (page: Page) => expect(page.getByRole("heading", { name: /Lost Relic/ })).toBeVisible(),
  },
];

test.describe("전시실 화면", () => {
  for (const screen of WEB_PAGES) {
    test(screen.name, async ({ page }) => {
      await page.goto(screen.path);
      await screen.ready(page);
      await settle(page);
      await expect(page).toHaveScreenshot(`${screen.name}.png`);
    });
  }
});

test.describe("관리 화면", () => {
  test("login", async ({ page }) => {
    await page.goto(`${ADMIN_URL}/login`);
    await expect(page.getByRole("button", { name: "게스트로 둘러보기" })).toBeEnabled();
    await settle(page);
    await expect(page).toHaveScreenshot("admin-login.png");
  });

  test("dashboard", async ({ page }) => {
    await page.goto(`${ADMIN_URL}/login`);
    await page.getByRole("button", { name: "게스트로 둘러보기" }).click();
    await expect(page.getByRole("heading", { name: /게스트님, 반갑습니다/ })).toBeVisible();
    await settle(page);
    await expect(page).toHaveScreenshot("admin-dashboard.png");
  });
});

/** Storybook 스토리. 시간이 지나며 바뀌는 스토리(투어 자동 재생)는 뺀다. 데스크톱에서만 찍는다(스토리는 화면 크기와 상관없이 같다). */
const SKIP_STORIES = new Set(["features-tourcontrols--play"]);

test.describe("Storybook 스토리", () => {
  test.skip(({ isMobile }) => isMobile, "스토리는 데스크톱에서만 비교한다");

  test("모든 스토리", async ({ page, request }) => {
    test.slow();
    const ids = storyIds(await (await request.get("/storybook/index.json")).json())
      .filter((id) => !SKIP_STORIES.has(id))
      .sort();
    expect(ids.length).toBeGreaterThan(10);
    for (const id of ids) {
      await test.step(id, async () => {
        await page.goto(`/storybook/iframe.html?id=${id}&viewMode=story`);
        await expect(page.locator("#storybook-root > *").first()).toBeVisible();
        await settle(page);
        await expect.soft(page).toHaveScreenshot(`story-${id}.png`);
      });
    }
  });
});
