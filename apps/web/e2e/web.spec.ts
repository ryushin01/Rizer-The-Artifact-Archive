import { expect, type Locator, type Page, test } from "@playwright/test";

import { ADMIN_URL } from "./env";
import { expectNoA11yViolations, expectNotFound, skipGate, waitForMarkersToSettle } from "./helpers";

test.describe("첫 화면", () => {
  test("입장 화면을 지나면 같은 탭에서는 다시 보이지 않는다", async ({ page }) => {
    await page.goto("/");
    const enter = page.getByRole("button", { name: /아카이브 입장/ });
    await expect(enter).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByRole("heading", { level: 1, name: /Legends/ })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("입장 화면이 열린 동안에는 초점이 가려진 메뉴·바로가기 링크로 빠지지 않는다", async ({ page }) => {
    await page.goto("/");
    const enter = page.getByRole("button", { name: /아카이브 입장/ });
    await expect(enter).toBeFocused();
    // 입장 화면 밖이 모두 막혀 있으므로 초점은 입장 버튼과 브라우저 UI(문서 밖이라 body로 보인다) 사이만 오간다.
    // 네이티브 모달(<dialog>)과 같은 동작이다. 페이지의 다른 요소(바로가기 링크·메뉴)에 닿으면 실패한다.
    const where = () =>
      page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return "browser";
        return el.closest('[role="dialog"]') ? "dialog" : `outside: ${el.outerHTML.slice(0, 80)}`;
      });
    for (const key of ["Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      expect(await where()).toMatch(/^(dialog|browser)$/);
      // 브라우저 UI로 나갔다가 한 번 더 누르면 다시 입장 버튼이다.
      if ((await where()) === "browser") {
        await page.keyboard.press(key);
        await expect(enter).toBeFocused();
      }
    }
    await enter.click();
    await expect(page.getByRole("dialog")).toBeHidden();
    // 들어가면 막았던 것을 모두 푼다.
    expect(await page.evaluate(() => [...document.body.children].filter((el) => el.hasAttribute("inert")).length)).toBe(0);
  });

  test("섹션과 메뉴가 있고 접근성 위반이 없다", async ({ page }) => {
    await skipGate(page);
    await page.goto("/");
    for (const name of ["먼저 만나는 대표 유물", "열 갈래의 신화, 열 개의 전시실", "처음 글로 남은 순간"]) {
      await expect(page.getByRole("heading", { name })).toBeVisible();
    }
    await expect(page.getByRole("navigation", { name: "주 메뉴" })).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("움직임 효과를 끌 수 있다", async ({ page }) => {
    await skipGate(page);
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "움직임 효과" });
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
  });
});

test.describe("아카이브", () => {
  test.beforeEach(async ({ page }) => skipGate(page));

  test("연표에서 고른 시대를 아카이브의 시대 조건으로 이어 연다", async ({ page }) => {
    await page.goto("/");
    const timeline = page.locator("#timeline");
    await timeline.getByRole("button", { name: /1001~1500년/ }).click();
    const link = timeline.getByRole("link", { name: /1001~1500년 유물 \d+점을 아카이브에서 보기/ });
    const count = Number((await link.textContent())!.match(/(\d+)점/)![1]);
    await link.click();
    await expect(page).toHaveURL(/\/artifacts\?era=medieval$/);
    const search = page.getByRole("search");
    await expect(search.getByRole("combobox", { name: "시대" })).toHaveValue("medieval");
    await expect(search.getByRole("status")).toHaveText(`유물 ${count}점`);
  });

  test("검색어와 맞은 부분을 카드에서 강조한다", async ({ page }) => {
    await page.goto("/artifacts?q=%EB%AC%B4%EC%A7%80%EA%B0%9C");
    const results = page.getByRole("list", { name: "검색 결과" });
    await expect(results.getByRole("link").first()).toBeVisible();
    // 주석에서 맞은 결과는 그 주석 줄의 "무지개"가 강조된다.
    await expect(results.locator("mark", { hasText: "무지개" }).first()).toBeVisible();
  });

  test("유물을 보고 오면 아카이브 아래에 최근 본 유물로 남고, 지울 수 있다", async ({ page }) => {
    await page.goto("/artifacts/excalibur");
    // 기록은 화면이 수화된 뒤(effect)에 남는다. 저장될 때까지 기다린 뒤 아카이브로 간다.
    await expect.poll(() => page.evaluate(() => localStorage.getItem("rizer:recent:ko"))).toContain("excalibur");
    await page.goto("/artifacts");
    const recent = page.getByRole("region", { name: "최근 본 유물" });
    await expect(recent.getByRole("link", { name: "엑스칼리버" })).toHaveAttribute("href", "/artifacts/excalibur");
    await expectNoA11yViolations(page);
    await recent.getByRole("button", { name: "기록 지우기" }).click();
    await expect(recent).toBeHidden();
    await expect(page.getByText("최근 본 유물 기록을 지웠습니다.")).toBeAttached();
  });

  test("검색어와 전시실로 거르고 주소에 남긴다", async ({ page }) => {
    await page.goto("/artifacts");
    // 다른 테스트가 동시에 유물을 공개할 수 있어 정확한 개수는 단위 테스트에서 확인한다.
    await expect(page.getByRole("search").getByRole("status")).toHaveText(/^유물 \d+점$/);
    // 브라우저는 관리 화면의 공개 API를 직접 부르지 않고, 공개 사이트의 검색 API(캐시를 거침)를 부른다.
    const adminCalls: string[] = [];
    page.on("request", (r) => r.url().startsWith(`${ADMIN_URL}/api/public`) && adminCalls.push(r.url()));
    const searched = page.waitForResponse((r) => r.url().includes("/api/search?") && r.url().includes("q="));
    await page.getByRole("searchbox", { name: "검색" }).fill("토르");
    expect((await searched).status()).toBe(200);
    expect(adminCalls).toEqual([]);
    // 해설과 주석까지 찾으므로 여러 점이 나오고, 이름이 맞는 쪽이 앞에 온다.
    await expect(page.getByRole("search").getByRole("status")).toHaveText(/^유물 \d+점$/);
    await expect(page.getByRole("link", { name: "묠니르" })).toBeVisible();
    await expect(page).toHaveURL(/q=%ED%86%A0%EB%A5%B4/);

    await page.getByRole("button", { name: "조건 지우기" }).click();
    await page.getByRole("radio", { name: "한국 신화와 설화" }).check();
    await expect(page.getByRole("search").getByRole("status")).toHaveText("유물 24점");
    await expect(page).toHaveURL(/gallery=korean/);
    await expectNoA11yViolations(page);
  });

  test("한 묶음씩 보여 주고, 더 보기로 이어 붙이면 새 카드로 초점이 간다", async ({ page }) => {
    await page.goto("/artifacts");
    const cards = page.getByRole("list", { name: "검색 결과" }).getByRole("listitem");
    await expect(cards).toHaveCount(24);
    await expect(page.getByText(/^\d+점 중 24점$/)).toBeVisible();
    await page.getByRole("button", { name: "유물 더 보기" }).click();
    await expect(cards).toHaveCount(48);
    await expect(cards.nth(24).getByRole("link")).toBeFocused();
    await expect(page.getByText(/^\d+점 중 48점$/)).toBeVisible();
    // 페이지 나누기는 화면 주소에 남기지 않는다.
    await expect(page).toHaveURL(/\/artifacts$/);
    await expectNoA11yViolations(page);
  });

  test("주석에서 맞은 검색 결과는 카드에 그 주석을 보이고, 누르면 그 주석으로 바로 연다", async ({ page }) => {
    await page.goto("/artifacts?q=%EB%8D%A9%EA%B5%B4");
    const card = page.getByRole("link", { name: "성배", exact: true });
    await expect(card).toHaveAttribute("href", "/artifacts/holy-grail?note=2");
    await expect(card).toHaveAccessibleDescription("주석 02 · 포도 덩굴 속 인물");
    await card.click();
    await expect(page).toHaveURL(/\/artifacts\/holy-grail\?note=2$/);
    await expect(page.getByRole("button", { name: /포도 덩굴 속 인물/, pressed: true })).toBeVisible();
  });

  test("60자를 넘는 검색어도 다른 조건을 지우지 않는다", async ({ page }) => {
    await page.goto(`/artifacts?gallery=norse&q=${"가".repeat(70)}`);
    await expect(page.getByRole("radio", { name: "북유럽·게르만 신화" })).toBeChecked();
    await expect(page.getByRole("searchbox")).toHaveValue("가".repeat(60));
  });

  test("주소의 조건으로 서버에서 바로 거른다", async ({ page }) => {
    await page.goto("/artifacts?gallery=norse");
    await expect(page.getByRole("search").getByRole("status")).toHaveText("유물 38점");
    await expect(page.getByRole("radio", { name: "북유럽·게르만 신화" })).toBeChecked();
  });
});

test.describe("유물 화면", () => {
  test.beforeEach(async ({ page }) => skipGate(page));

  test("나란히 보기: 관련 유물을 골라 딥줌으로 함께 보고, 닫으면 연 버튼으로 초점이 돌아온다", async ({ page }) => {
    await page.goto("/artifacts/excalibur");
    const open = page.getByRole("button", { name: "나란히 보기" });
    await open.click();
    const dialog = page.getByRole("dialog", { name: "나란히 보기" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("group", { name: "엑스칼리버 딥줌 뷰어" })).toBeVisible();
    // 함께 볼 유물을 바꾸면 오른쪽 칸이 그 유물로 바뀐다.
    const pick = dialog.getByRole("combobox", { name: "함께 볼 유물" });
    const second = (await pick.locator("option").nth(1).textContent())!;
    // 화살표는 직접 그려, 오른쪽 끝과의 간격을 글자와 왼쪽 끝의 간격과 같게 둡니다.
    const gap = await pick.evaluate((select) => {
      const box = select.getBoundingClientRect();
      const icon = select.parentElement?.querySelector("svg")?.getBoundingClientRect();
      const style = getComputedStyle(select);
      return {
        appearance: style.appearance,
        left: parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft),
        right: box.right - (icon?.right ?? box.right),
      };
    });
    expect(gap.appearance).toBe("none");
    expect(Math.abs(gap.right - gap.left)).toBeLessThan(0.5);
    await pick.selectOption({ index: 1 });
    await expect(dialog.getByRole("group", { name: `${second} 딥줌 뷰어` })).toBeVisible();
    await expect(dialog.getByRole("checkbox", { name: "확대·이동 맞추기" })).toBeChecked();
    await expect(dialog.locator(".openseadragon-canvas")).toHaveCount(2, { timeout: 20_000 });
    await expectNoA11yViolations(page);
    // 확대 버튼은 두 사진을 함께 키운다.
    await dialog.getByRole("button", { name: "확대", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
  });

  test("딥줌 뷰어와 주석, 안내 투어", async ({ page }) => {
    await page.goto("/artifacts/excalibur");
    await expect(page.getByRole("heading", { level: 1, name: "엑스칼리버" })).toBeVisible();
    // 타일을 불러와 주석 번호 버튼을 얹는다.
    const markers = page.getByRole("button", { name: /^주석 \d: / });
    await expect(markers).toHaveCount(4, { timeout: 20_000 });

    await markers.nth(1).click();
    await expect(page.getByRole("button", { name: /십자형 코등이/, pressed: true })).toBeVisible();

    // 고른 주석(2번)에서 투어를 이어 간다.
    await page.getByRole("button", { name: "안내 투어 재생" }).click();
    await expect(page.getByRole("button", { name: "투어 멈춤" })).toBeVisible();
    await expect(page.getByText("02 / 04")).toBeVisible();
    await page.getByRole("button", { name: "다음 주석" }).click();
    await expect(page.getByText("03 / 04")).toBeVisible();

    // 사진 속 실제 소장품은 이름만 보이고, 소장처·라이선스는 README의 출처에 있다.
    await expect(page.getByRole("region", { name: "사진 속 실제 소장품" })).toContainText("Hand-and-a-Half Sword");
    await expect(page.getByRole("contentinfo").getByRole("link", { name: /이미지·글꼴 출처 \(README\)/ })).toHaveAttribute(
      "href",
      /Rizer-The-Artifact-Archive#출처$/,
    );
    // 뷰어가 주석으로 움직이는 동안에는 번호 버튼이 도구 막대 밑을 잠깐 지나간다. 멈춘 뒤에 검사한다.
    await waitForMarkersToSettle(page);
    await expectNoA11yViolations(page);
  });

  test("전체 화면은 도구 막대·이동 버튼까지 함께 띄우고, 다시 누르면 끝난다", async ({ page }) => {
    await page.goto("/artifacts/excalibur");
    const viewer = page.getByRole("region", { name: "엑스칼리버 딥줌 뷰어" });
    await expect(viewer.getByRole("button", { name: /^주석 1: / })).toBeVisible({ timeout: 20_000 });
    const button = viewer.getByRole("button", { name: "전체 화면" });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => document.fullscreenElement?.getAttribute("aria-label"))).toBe("엑스칼리버 딥줌 뷰어");
    await expect(viewer.getByRole("button", { name: "확대" })).toBeVisible();
    await expect(viewer.getByRole("group", { name: "사진 이동" })).toBeVisible();
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "false");
    expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
  });

  test("요소 전체 화면을 지원하지 않는 브라우저(iPhone)에서는 전체 화면 버튼을 숨긴다", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(Document.prototype, "fullscreenEnabled", { get: () => false }));
    await page.goto("/artifacts/excalibur");
    const viewer = page.getByRole("region", { name: "엑스칼리버 딥줌 뷰어" });
    await expect(viewer.getByRole("button", { name: "확대" })).toBeVisible();
    await expect(viewer.getByRole("button", { name: "전체 화면" })).toHaveCount(0);
  });

  test("끌기 없이 이동 버튼으로 사진을 옮긴다", async ({ page }) => {
    await page.goto("/artifacts/excalibur");
    const marker = page.getByRole("button", { name: /^주석 1: / });
    await expect(marker).toBeVisible({ timeout: 20_000 });
    const pan = page.getByRole("group", { name: "사진 이동" });
    const x = async () => (await marker.boundingBox())!.x;
    const before = await x();
    // 오른쪽을 보려고 옮기면 사진 위의 표시는 왼쪽으로 간다.
    await pan.getByRole("button", { name: "오른쪽으로 이동" }).click();
    await expect.poll(x).toBeLessThan(before - 20);
    const afterRight = await x();
    await pan.getByRole("button", { name: "왼쪽으로 이동" }).click();
    await expect.poll(x).toBeGreaterThan(afterRight + 20);
  });

  test("좁은 화면과 창 크기 변경에도 해상도 표시가 이동 버튼·미니맵과 겹치지 않는다", async ({ page }) => {
    const overlaps = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
      a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    const label = page.getByText(/^\d+×\d+$|^[\d,]+ × [\d,]+ PX$/).filter({ visible: true });
    const pan = page.getByRole("group", { name: "사진 이동" });
    const navigator = page.locator(".navigator");

    // 넓은 화면에서 열면 미니맵이 보인다.
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/artifacts/excalibur");
    await expect(page.getByRole("button", { name: /^주석 1: / })).toBeVisible({ timeout: 20_000 });
    await expect(navigator).toBeVisible();

    // 창을 좁히면 미니맵이 숨고, 320px(WCAG 1.4.10 재배치 기준 너비)에서도 표시와 버튼이 겹치지 않는다.
    for (const width of [700, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(navigator).toBeHidden();
      await expect(label).toBeVisible();
      expect(overlaps((await label.boundingBox())!, (await pan.boundingBox())!)).toBe(false);
    }
  });

  test("주석 바로가기 주소로 들어오면 그 주석이 열리고, 고르면 주소가 따라 바뀐다", async ({ page }) => {
    await page.goto("/artifacts/excalibur?note=3");
    await expect(page.getByRole("button", { name: /^03\s*곧은 양날$/, pressed: true })).toBeVisible({ timeout: 20_000 });
    const tip = page.getByRole("button", { name: /^04\s*칼끝$/ });
    await tip.click();
    await expect(page).toHaveURL(/\?note=4$/);
    await expect(page.getByRole("button", { name: "이 주석 링크 복사" })).toBeVisible();
    // 다시 누르면 닫히고 주소에서도 빠진다.
    await tip.click();
    await expect(page).toHaveURL(/\/artifacts\/excalibur$/);
  });

  test("구조화 데이터(JSON-LD)와 사이트맵의 언어 대체 주소가 있다", async ({ page, request }) => {
    await page.goto("/artifacts/excalibur");
    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
    expect(data["@graph"][0]).toMatchObject({ "@type": "CreativeWork", name: "엑스칼리버", inLanguage: "ko" });
    expect(data["@graph"][1]["@type"]).toBe("BreadcrumbList");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toMatch(/<xhtml:link rel="alternate" hreflang="en" href="[^"]*\/en\/artifacts\/excalibur"/);
  });

  test("유물마다 공유 이미지가 있다", async ({ page, request }) => {
    await page.goto("/artifacts/excalibur");
    const og = await page.locator('meta[property="og:image"]').first().getAttribute("content");
    expect(og).toContain("/artifacts/excalibur/opengraph-image");
    const res = await request.get(new URL(og!).pathname + new URL(og!).search);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
    expect((await res.body()).byteLength).toBeGreaterThan(20_000);
  });

  test("다른 영역 안에 든 주석 번호도 마우스로 누를 수 있다", async ({ page }) => {
    // 카바차와 쿤달라: 1번 영역이 2번 영역 안에 있다. 바깥 영역이 클릭을 가로채면 안 된다.
    await page.goto("/artifacts/kavacha-kundala");
    const first = page.getByRole("button", { name: /^주석 1: / });
    await expect(first).toBeVisible({ timeout: 20_000 });
    await first.click({ timeout: 5_000 });
    await expect(page.getByRole("button", { name: /가루다를 탄 비슈누/, pressed: true })).toBeVisible();
  });

  test("합성 이미지는 구성 소장품을 모두 밝힌다", async ({ page }) => {
    await page.goto("/artifacts/cheonbuin");
    await expect(page.getByText(/합성 이미지입니다/)).toBeVisible();
    // 구성 소장품 이름은 '사진 속 실제 소장품'에 보이고, 원본 링크는 README의 출처에 있다.
    const objects = page.getByRole("region", { name: "사진 속 실제 소장품" });
    for (const name of ["Short Sword (Duan Jian)", "Mirror in Han style", "Dōtaku (Bronze Bell)"]) {
      await expect(objects.getByText(name, { exact: true })).toBeVisible();
    }
  });

  test("없는 유물은 404", async ({ page }) => {
    await page.goto("/artifacts/no-such-relic");
    await expectNotFound(page);
  });
});

test.describe("사라진 유물 연재", () => {
  test("목록에서 한 회를 읽고, 다음 회와 유물로 이어지고, 유물에서 다시 돌아온다", async ({ page }) => {
    await page.goto("/lost");
    await expect(page.getByRole("heading", { level: 1, name: "사라진 유물" })).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole("link", { name: /불길 속의 옥새/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "불길 속의 옥새" })).toBeVisible();
    await expect(page.getByRole("region", { name: "마지막으로 본 기록" }).getByRole("listitem")).toHaveCount(4);
    // 대신 찍은 사진이라는 안내가 늘 함께 나온다.
    await expect(page.getByRole("figure")).toContainText("사라진 물건이라 사진이 없어");
    await expectNoA11yViolations(page);

    await page
      .getByRole("navigation", { name: "앞뒤 회" })
      .getByRole("link", { name: /바다에 가라앉은 검/ })
      .click();
    await expect(page).toHaveURL(/\/lost\/kusanagi$/);
    await page.getByRole("link", { name: "유물 보기: 쿠사나기노츠루기" }).click();
    await expect(page).toHaveURL(/\/artifacts\/kusanagi$/);
    await page.getByRole("link", { name: "사라진 유물 연재에서 읽기: 바다에 가라앉은 검" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "바다에 가라앉은 검" })).toBeVisible();
  });

  test("영어판은 영어 글로 나온다", async ({ page }) => {
    await page.goto("/en/lost/holy-ampulla");
    await expect(page.getByRole("heading", { level: 1, name: "The vial broken with a hammer" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Last seen" })).toBeVisible();
    await expectNoA11yViolations(page);
  });
});

test.describe("유물 감정", () => {
  test.beforeEach(async ({ page }) => skipGate(page));

  test("확대하면 단서가 드러나고, 감정한 결과가 목록에 남는다", async ({ page }) => {
    await page.goto("/appraisals");
    await expect(page.getByRole("heading", { level: 1, name: "유물 감정" })).toBeVisible();
    await expect(page.getByText("8건 가운데 0건을 감정했습니다.")).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole("link", { name: /최후의 만찬의 잔/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "최후의 만찬의 잔" })).toBeVisible();

    // 사진 전체를 보는 동안에는 단서가 나오지 않고, 그곳을 크게 보면 나온다.
    const clues = page.getByRole("region", { name: "살펴볼 곳" });
    await expect(page.getByRole("button", { name: "확대", exact: true })).toBeEnabled();
    await expect(clues.getByText("단서 3개 가운데 0개를 찾았습니다.")).toBeVisible();
    await clues.getByRole("button", { name: /아래쪽 받침은 잔의 것일까요/ }).click();
    await expect(clues.getByText("단서 3개 가운데 1개를 찾았습니다.")).toBeVisible();
    await expect(clues.getByRole("status")).toContainText("단서를 찾았습니다. 짧은 굽 위에");
    await expectNoA11yViolations(page);

    await page.getByRole("button", { name: "말과 다르다" }).click();
    await expect(page.getByRole("heading", { name: "맞혔습니다" })).toBeFocused();
    await expect(page.getByText(/The Antioch "Chalice"/)).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole("link", { name: "의뢰 목록" }).click();
    await expect(page.getByText("8건 가운데 1건을 감정했습니다.")).toBeVisible();
    await expect(page.getByRole("link", { name: /최후의 만찬의 잔/ })).toContainText("바르게 감정함");
  });

  test("사진이 열리기 전에 누른 그곳으로 확대도 열린 뒤에 이루어진다", async ({ page }) => {
    // 사진 정보를 늦게 주어, 뷰어가 열리기 전에 누른 상황을 만든다.
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(/\.dzi(\?|$)/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/appraisals/holy-grail");
    const clues = page.getByRole("region", { name: "살펴볼 곳" });
    await expect(page.getByRole("button", { name: "확대", exact: true })).toBeDisabled();
    await clues.getByRole("button", { name: /아래쪽 받침은 잔의 것일까요/ }).click();
    await expect(clues.getByText("단서 3개 가운데 0개를 찾았습니다.")).toBeVisible();
    release();
    await expect(clues.getByText("단서 3개 가운데 1개를 찾았습니다.")).toBeVisible();
  });

  test("버튼으로만 확대하고 옮겨도 단서를 찾는다", async ({ page }) => {
    await page.goto("/appraisals/yata-no-kagami");
    const zoomIn = page.getByRole("button", { name: "확대", exact: true });
    await expect(zoomIn).toBeEnabled();
    // 거울의 꼭지는 사진 한가운데라 확대만 거듭하면 화면을 채운다.
    const clues = page.getByRole("region", { name: "살펴볼 곳" });
    // 같은 글이 화면 낭독기용 알림에도 있어 눈에 보이는 목록에서 찾는다.
    const finding = clues.getByRole("listitem").getByText(/끈을 꿰어 걸거나 쥐던 꼭지/);
    for (let i = 0; i < 6 && !(await finding.isVisible()); i += 1) {
      await zoomIn.click();
      await page.waitForTimeout(1500);
    }
    await expect(finding).toBeVisible();
  });
});

test.describe("영어판", () => {
  test.beforeEach(async ({ page }) => skipGate(page));

  test("첫 화면이 영어로 나오고 언어 표시가 맞으며 접근성 위반이 없다", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("navigation", { name: "Main menu" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeAttached();
    await expectNoA11yViolations(page);
  });

  test("입장 화면도 영어로 나온다", async ({ browser }) => {
    const page = await browser.newPage();
    await page.goto("/en");
    await expect(page.getByRole("button", { name: /Enter the archive/ }).first()).toBeFocused();
    await page.close();
  });

  test("유물 해설과 주석이 영어로 나오고, 한국어판과 오갈 수 있다", async ({ page }) => {
    await page.goto("/en/artifacts/excalibur");
    await expect(page.getByRole("heading", { level: 1, name: "Excalibur" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Story" })).toBeVisible();
    await expect(page.locator('link[rel="alternate"][hreflang="ko"]')).toHaveAttribute("href", /\/artifacts\/excalibur$/);
    await expectNoA11yViolations(page);

    await page.getByRole("navigation", { name: "Main menu" }).getByRole("link", { name: "한국어" }).click();
    await expect(page).toHaveURL(/\/artifacts\/excalibur$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ko");
    await expect(page.getByRole("heading", { level: 1, name: "엑스칼리버" })).toBeVisible();

    await page.getByRole("navigation", { name: "주 메뉴" }).getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en\/artifacts\/excalibur$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("휴대폰의 아래 메뉴에서 마지막 글자까지 잘리지 않는다", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    for (const [address, menu, last] of [
      ["/lost", "주 메뉴", "English"],
      ["/en/lost", "Main menu", "한국어"],
    ] as const) {
      await page.goto(address);
      const nav = page.getByRole("navigation", { name: menu });
      await expect(nav.getByRole("link", { name: last })).toBeVisible();
      // 메뉴 목록은 넘치면 옆으로 밀리므로, 넘친 길이가 0이어야 모두 보입니다.
      expect(await nav.getByRole("list").evaluate((list) => list.scrollWidth - list.clientWidth)).toBe(0);
    }
  });

  test("영어로 검색하고, 더 보기로 이어 붙인 카드도 영어다", async ({ page }) => {
    await page.goto("/en/artifacts");
    const cards = page.getByRole("list", { name: "Search results" }).getByRole("listitem");
    await expect(cards).toHaveCount(24);
    await page.getByRole("button", { name: "Show more artifacts" }).click();
    await expect(cards).toHaveCount(48);
    await expect(cards.nth(30)).not.toHaveText(/[가-힣]/);

    await page.getByRole("searchbox", { name: /Search/ }).fill("thor");
    await expect(page.getByRole("link", { name: /Mjölnir/ }).first()).toBeVisible();
    await expect(page).toHaveURL(/\/en\/artifacts\?.*q=thor/);
  });

  test("카드를 눌러도 영어판에 머문다", async ({ page }) => {
    await page.goto("/en/artifacts");
    await page.getByRole("list", { name: "Search results" }).getByRole("link").first().click();
    await expect(page).toHaveURL(/\/en\/artifacts\/[a-z-]+/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("없는 주소는 영어 404 화면이다", async ({ page }) => {
    await page.goto("/en/artifacts/no-such-relic");
    await expectNotFound(page, "en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.goto("/en/no/such/page");
    await expectNotFound(page, "en");
    await expect(page).toHaveTitle(/Page not found/);
    // 없는 유물은 서버가 그린 첫 HTML에도 같은 제목이 들어 있다. 없는 주소는 본문 없는 오류 셸이라 화면이 맞춘다.
    const html = await (await page.request.get("/en/artifacts/no-such-relic")).text();
    expect(html).toMatch(/<title>Page not found · Rizer Archive<\/title>/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("유물별 공유 이미지가 만들어진다", async ({ page, request }) => {
    // 라우트 그룹 안의 공유 이미지는 주소 끝에 해시가 붙으므로, 화면의 og:image가 가리키는 주소를 받는다.
    await page.goto("/en/artifacts/excalibur");
    const url = await page.locator('meta[property="og:image"]').first().getAttribute("content");
    expect(url).toMatch(/\/en\/artifacts\/excalibur\/opengraph-image/);
    const response = await request.get(new URL(url!).pathname);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  });
});

test.describe("디자인 시스템", () => {
  test("바닥글에서 사이트와 함께 배포한 Storybook으로 간다", async ({ page }) => {
    await skipGate(page);
    await page.goto("/");
    const link = page.getByRole("link", { name: "디자인 시스템(Storybook)" });
    await expect(link).toHaveAttribute("href", "/storybook/index.html");
    await link.click();
    await expect(page).toHaveURL(/\/storybook\/index\.html/);
    // 미리보기 iframe은 같은 출처에서만 허용한다.
    await expect(page.frameLocator("#storybook-preview-iframe").locator("#storybook-root > *").first()).toBeVisible({
      timeout: 30_000,
    });
  });

  test("Storybook 주소는 index.html로 보내고 같은 출처 프레임만 허용한다", async ({ request }) => {
    const folder = await request.get("/storybook", { maxRedirects: 0 });
    expect(folder.status()).toBe(307);
    expect(folder.headers().location).toMatch(/\/storybook\/index\.html$/);
    const page = await request.get("/storybook/index.html");
    expect(page.headers()["x-frame-options"]).toBe("SAMEORIGIN");
    expect(page.headers()["content-security-policy"]).toContain("frame-ancestors 'self'");
    const home = await request.get("/");
    expect(home.headers()["x-frame-options"]).toBe("DENY");
  });
});

test.describe("화면 전환", () => {
  test.beforeEach(async ({ page }) => skipGate(page));

  /**
   * 화면 전환(React <ViewTransition> → document.startViewTransition)을 기록한다.
   * 전환이 시작될 때마다 횟수를 세고, 애니메이션이 준비되면(ready) 움직이는 겹침 층의 이름(예: ::view-transition-group(artifact-…))을 모은다.
   */
  async function recordTransitions(page: Page) {
    await page.addInitScript(() => {
      const w = window as unknown as { __vt: { count: number; pseudos: string[]; longest: number } };
      w.__vt = { count: 0, pseudos: [], longest: 0 };
      const start = document.startViewTransition?.bind(document);
      if (!start) return;
      document.startViewTransition = ((arg: Parameters<typeof start>[0]) => {
        const transition = start(arg);
        w.__vt.count += 1;
        void transition.ready
          .then(() => {
            for (const animation of document.getAnimations()) {
              const effect = animation.effect;
              if (!(effect instanceof KeyframeEffect) || !effect.pseudoElement?.startsWith("::view-transition")) continue;
              w.__vt.pseudos.push(effect.pseudoElement);
              // 가장 긴 애니메이션의 끝 시각(ms). 움직임을 끄면 0이어야 한다.
              w.__vt.longest = Math.max(w.__vt.longest, Number(effect.getComputedTiming().endTime));
            }
          })
          .catch(() => {});
        return transition;
      }) as typeof document.startViewTransition;
    });
  }
  const transitions = (page: Page) =>
    page.evaluate(() => (window as unknown as { __vt: { count: number; pseudos: string[]; longest: number } }).__vt);
  /**
   * 기록된 겹침 층 가운데, 도착점(new)까지 있는 유물 공유 요소(artifact-…)의 이름들. 실제로 "날아가는" 짝이다.
   * 떠나는 쪽만 이름을 받은 경우(old만 있음)는 제자리에서 흐려질 뿐이라 세지 않는다.
   */
  const morphNames = async (page: Page) => [
    ...new Set((await transitions(page)).pseudos.flatMap((p) => p.match(/^::view-transition-new\(artifact-([^)]+)\)$/)?.[1] ?? [])),
  ];

  /** 수화(hydration)가 끝나 클라이언트 이동이 될 때까지 기다린다. */
  async function waitForHydration(page: Page) {
    await page.waitForFunction(() => Boolean((window as unknown as { next?: { router?: unknown } }).next?.router));
  }

  /** 화면이 열린 뒤 몇 프레임 기다린다(스크롤 복원이 끝난 뒤 사람이 스크롤하듯 움직이려고). */
  const waitForFrames = (page: Page, frames = 15) =>
    page.evaluate(
      (count) =>
        new Promise<void>((resolve) => {
          let left = count;
          const tick = () => (--left <= 0 ? resolve() : requestAnimationFrame(tick));
          requestAnimationFrame(tick);
        }),
      frames,
    );
  const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
  const reduceMotion = (page: Page) => page.addInitScript(() => localStorage.setItem("rizer:motion", "reduce"));
  /** 검색 결과의 카드 링크(카드 이름) */
  const resultLinks = (page: Page) => page.getByRole("list", { name: "검색 결과" }).getByRole("link");
  const slugOf = async (link: Locator) => (await link.getAttribute("href"))!.split("/").pop()!.split("?")[0];

  /** 아카이브를 내려 여덟 번째 카드가 보이게 하고, 그 위치와 카드의 slug를 돌려준다. */
  async function scrollArchive(page: Page) {
    await page.goto("/artifacts");
    await waitForHydration(page);
    await waitForFrames(page);
    const link = resultLinks(page).nth(7);
    await link.scrollIntoViewIfNeeded();
    await waitForFrames(page, 3);
    const position = await scrollY(page);
    expect(position).toBeGreaterThan(0);
    return { position, slug: await slugOf(link) };
  }

  /*
   * 카드 사진이 딥줌 뷰어로 커지는 공유 요소 전환은, 새 화면이 같은 순간에 다 그려질 때(미리 받은 정적 화면)만 짝이 생긴다.
   * E2E의 서버 모드 빌드는 관리 화면 없이 만들어 유물 화면이 부분 정적(◐)이라, 이동하면 "불러오는 중"을 거쳐 내용이 흐릿하게 나타난다.
   * 그래서 여기서는 어느 쪽이든 성립하는 것(전환이 일어나고, 누른 유물 말고는 짝이 생기지 않음)을 본다.
   * 정적 데모(운영)에서의 커지는 움직임은 docs/ARCHITECTURE.md의 "화면 전환 점검"으로 확인한다.
   */
  test("유물 카드를 누르면 화면 전환이 일어나고, 누른 유물 말고는 공유 요소 짝이 생기지 않는다", async ({ page }) => {
    await recordTransitions(page);
    await page.goto("/artifacts");
    await waitForHydration(page);
    // 카드가 자리 잡을 때까지(다음 프레임) 기다린다.
    await waitForFrames(page, 3);
    const link = resultLinks(page).first();
    const slug = await slugOf(link);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/artifacts/${slug}$`));
    await expect(page.getByRole("region", { name: /딥줌 뷰어/ })).toBeVisible();
    await expect.poll(async () => (await transitions(page)).count).toBeGreaterThan(0);
    expect((await morphNames(page)).filter((name) => name !== slug)).toEqual([]);
  });

  test("관련 유물로 가면 떠나는 뷰어는 짝을 만들지 않는다", async ({ page }) => {
    await recordTransitions(page);
    await page.goto("/artifacts/excalibur");
    await waitForHydration(page);
    // 사진이 열려야 떠나는 뷰어의 공유가 꺼진다(막 들어온 동안만 켬).
    await expect(page.locator(".rz-marker").first()).toBeAttached({ timeout: 20_000 });
    const related = page
      .getByRole("region", { name: /다른 유물/ })
      .getByRole("link")
      .first();
    const slug = await slugOf(related);
    await related.click();
    await expect(page).toHaveURL(new RegExp(`/artifacts/${slug}$`));
    await expect(page.getByRole("region", { name: /딥줌 뷰어/ })).toBeVisible();
    await expect.poll(async () => (await transitions(page)).count).toBeGreaterThan(0);
    expect(await morphNames(page)).not.toContain("excalibur");
  });

  test("사이트의 움직임 설정을 끄면 전환은 일어나도 아무것도 움직이지 않는다", async ({ page }) => {
    await reduceMotion(page);
    await recordTransitions(page);
    await page.goto("/artifacts");
    await waitForHydration(page);
    const link = resultLinks(page).first();
    const slug = await slugOf(link);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/artifacts/${slug}$`));
    await expect(page.getByRole("region", { name: /딥줌 뷰어/ })).toBeVisible();
    await expect.poll(async () => (await transitions(page)).count).toBeGreaterThan(0);
    // 겹침 층의 애니메이션을 모두 없애므로(길이 0) 움직이는 것이 없다.
    expect((await transitions(page)).longest).toBe(0);
  });

  for (const motion of ["켬", "끔"] as const) {
    test(`아카이브에서 유물 상세로 갔다 뒤로 가면 보던 자리로 돌아온다(움직임 ${motion})`, async ({ page }) => {
      if (motion === "끔") await reduceMotion(page);
      const { position, slug } = await scrollArchive(page);
      await resultLinks(page).nth(7).click();
      await expect(page).toHaveURL(new RegExp(`/artifacts/${slug}$`));
      await expect(page.getByRole("region", { name: /딥줌 뷰어/ })).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL(/\/artifacts$/);
      await expect.poll(async () => Math.abs((await scrollY(page)) - position)).toBeLessThanOrEqual(10);
    });

    test(`첫 화면에서 아카이브로 갔다 뒤로 가면 첫 화면의 보던 자리로 돌아온다(움직임 ${motion})`, async ({ page }) => {
      if (motion === "끔") await reduceMotion(page);
      await page.goto("/");
      await waitForHydration(page);
      // 첫 화면의 섹션은 셸보다 늦게 온다. 다 온 뒤에 내린다.
      await expect(page.getByRole("heading", { name: "처음 글로 남은 순간" })).toBeAttached();
      await waitForFrames(page);
      await page.evaluate(() => window.scrollTo(0, 1200));
      await waitForFrames(page, 3);
      const position = await scrollY(page);
      expect(position).toBe(1200);
      // 머리글의 아카이브 링크를 누른 것과 같은 클라이언트 이동
      await page.evaluate(() =>
        (window as unknown as { next: { router: { push: (href: string) => void } } }).next.router.push("/artifacts"),
      );
      await expect(page).toHaveURL(/\/artifacts$/);
      await expect(page.getByRole("heading", { level: 1, name: "Archive" })).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole("heading", { name: "처음 글로 남은 순간" })).toBeAttached();
      await expect.poll(async () => Math.abs((await scrollY(page)) - position)).toBeLessThanOrEqual(10);
    });
  }

  /**
   * 목록은 셸보다 늦게 와서, 브라우저가 위치를 되살리는 때와 수화(hydration)의 순서가 매번 달라진다.
   * 자바스크립트를 1초 늦게 줘서, 느린 기기처럼 브라우저가 목록까지 받아 되살린 뒤에 수화되게 한다(그래도 위치가 남아야 한다).
   */
  test("새로고침해도 보던 자리를 지킨다", async ({ page }) => {
    const { position } = await scrollArchive(page);
    // 가로채기를 켜면 HTTP 캐시를 쓰지 않으므로 새로고침에서도 청크를 다시 받는다.
    await page.route("**/_next/static/chunks/**", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1_000));
      await route.continue();
    });
    await page.reload();
    await waitForHydration(page);
    await waitForFrames(page);
    expect(Math.abs((await scrollY(page)) - position)).toBeLessThanOrEqual(10);
  });

  test("전환 경계가 미리 그린 셸의 내용을 숨기지 않는다(자바스크립트 없이도 보임)", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    // 목록과 유물 상세는 페이지의 Suspense가 따로 미룬다("불러오는 중"). 셸에 있던 아카이브 제목과 소개만 본다.
    // (다른 프로젝트에서 화면 전환 경계가 품은 Suspense 때문에 자바스크립트 없이 내용이 숨은 일이 있었다.)
    await page.goto("/artifacts?gallery=norse");
    await expect(page.getByRole("heading", { level: 1, name: "Archive" })).toBeVisible();
    await expect(page.getByText("세계 곳곳의 전설 속 유물을")).toBeVisible();
    await context.close();
  });

  test("없는 주소는 화면 전환 영역 밖에서 404로 응답한다", async ({ request }) => {
    expect((await request.get("/no/such/page")).status()).toBe(404);
    expect((await request.get("/en/no/such/page")).status()).toBe(404);
  });
});
