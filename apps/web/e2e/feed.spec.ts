import { expect, test } from "@playwright/test";

import { OFFLINE_WEB_URL } from "./env";

/** 피드 본문에서 <item>들을 꺼낸다. 피드는 태그 사이에 공백이 없는 한 줄 XML이다. */
const itemsOf = (xml: string) => [...xml.matchAll(/<item>(.*?)<\/item>/g)].map((m) => m[1] ?? "");
const tagOf = (item: string, tag: string) => new RegExp(`<${tag}[^>]*>(.*?)</${tag}>`).exec(item)?.[1] ?? "";

async function expectValidFeed(body: string) {
  expect(body.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
  expect(body).toContain('<rss version="2.0"');
  expect(body).toContain("<language>ko</language>");
  expect(body).toMatch(/<atom:link href="https?:\/\/[^"]+\/feed\.xml" rel="self" type="application\/rss\+xml"\/>/);
  const items = itemsOf(body);
  expect(items.length).toBeGreaterThanOrEqual(20);
  expect(items.length).toBeLessThanOrEqual(50);
  const guids = new Set<string>();
  for (const item of items) {
    expect(tagOf(item, "title"), "제목").not.toBe("");
    expect(tagOf(item, "link"), "링크는 절대 주소").toMatch(/^https?:\/\//);
    expect(tagOf(item, "description"), "설명").not.toBe("");
    expect(Number.isNaN(Date.parse(tagOf(item, "pubDate"))), "pubDate").toBe(false);
    guids.add(tagOf(item, "guid"));
  }
  expect(guids.size, "guid는 항목마다 다르다").toBe(items.length);
  // 최신이 위
  const dates = items.map((item) => Date.parse(tagOf(item, "pubDate")));
  expect(dates).toEqual([...dates].sort((a, b) => b - a));
}

test.describe("RSS 피드", () => {
  test("/feed.xml은 RSS 2.0이고 최근 유물 소식과 변경 기록을 담는다", async ({ request }) => {
    const res = await request.get("/feed.xml");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("application/rss+xml");
    const body = await res.text();
    await expectValidFeed(body);
    expect(body).toContain("/artifacts/");
    expect(body).toContain("/releases/tag/v");
  });

  test("홈 <head>에 피드 자동 발견 링크가 있다", async ({ page }) => {
    await page.goto("/");
    const link = page.locator('head link[rel="alternate"][type="application/rss+xml"]');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute("href", /\/feed\.xml$/);
  });

  test("홈에는 제목(h1)이 하나뿐이다: 입장 화면이 열려 있어도", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    // 입장 화면은 제목이 있는 대화상자로 남는다(제목은 h2로 두어 페이지 제목과 겹치지 않는다).
    await expect(page.getByRole("dialog")).toHaveAccessibleName(/.+/);
  });

  test.describe("관리 화면(공개 API)이 꺼졌을 때", () => {
    test.use({ baseURL: OFFLINE_WEB_URL });

    test("저장해 둔 사본으로도 피드가 나온다", async ({ request }) => {
      const res = await request.get("/feed.xml");
      expect(res.status()).toBe(200);
      await expectValidFeed(await res.text());
    });
  });
});
