import { expect, type Page, test } from "@playwright/test";

import { ADMIN_URL, DB_DOWN_ADMIN_URL, OFFLINE_WEB_URL, WEB_PORT } from "./env";
import { expectNoA11yViolations, expectNoBrokenImages, expectNotFound, skipGate, waitForMarkersToSettle } from "./helpers";

/**
 * 포트폴리오라 외부 서비스가 끊겨도 전시실·관리 화면이 내용과 함께 보여야 한다.
 * - 외부 요청을 모두 막은 상태: localhost 밖으로 나가는 요청(글꼴 CDN, 지도·딥줌 타일 서버, 오류 수집 등)을 막고, 그런 요청이 아예 없는지 본다.
 * - 관리 화면(공개 API·DB)이 꺼진 상태(3182): 같은 빌드가 저장해 둔 사본으로 모든 화면을 그리는지 본다.
 * - 운영 DB가 끊긴 관리 화면(3183): 저장해 둔 사본(시드)을 읽기 전용 데모 모드로 보여 주는지 본다.
 * - 이미지 저장소가 끊긴 상태: 타일·미리보기를 받지 못해도 대체 이미지(미리보기 → LQIP)로 그려 화면이 비거나 깨지지 않는지 본다.
 * 모든 화면에서 axe 위반과 깨진 사진이 없어야 한다.
 */
const LOCAL = ["localhost", "127.0.0.1"];

async function blockExternal(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.context().route(
    (url) => !LOCAL.includes(url.hostname),
    async (route) => {
      external.push(route.request().url());
      await route.abort("internetdisconnected");
    },
  );
  return external;
}

/**
 * 이미지 저장소를 끊는다: 공개 사이트의 시드 타일(/tiles/…)과 관리 화면의 로컬 스토리지(/files/…, E2E·개발의 업로드·시드 이미지).
 * 운영의 R2·Blob 같은 외부 저장소가 끊긴 상황과 같다. only가 있으면 그 주소만 끊는다(예: 딥줌 타일만).
 */
async function blockTiles(page: Page, only?: RegExp) {
  await page.context().route(
    (url) => /^\/(tiles|files)\//.test(url.pathname) && (!only || only.test(url.pathname)),
    (route) => route.abort("internetdisconnected"),
  );
}

type Screen = {
  name: string;
  path: string;
  /**
   * 관리 화면이 꺼졌을 때 사본으로 그렸다는 안내가 꼭 나오는 화면(주소에 조건이 있어 요청 때 그리는 목록).
   * 빌드 때 미리 그린 화면(첫 화면·유물 상세)은 빌드 때 읽은 내용을 그대로 보여 주므로 안내가 없을 수 있다.
   */
  snapshot: boolean;
  ready: (page: Page) => Promise<void>;
};

const markers = (page: Page, locale: "ko" | "en" = "ko") =>
  page.getByRole("button", { name: locale === "ko" ? /^주석 \d+: / : /^Note \d+: / });

/** 전시실의 모든 화면: 목록, 검색(이름·주석), 거르기, 유물 상세 딥줌, 주석 바로가기, 전승 지도, 한국어·영어, 404 */
const WEB_SCREENS: Screen[] = [
  {
    name: "첫 화면과 전승 지도",
    path: "/",
    snapshot: false,
    ready: async (page) => {
      await expect(page.getByRole("heading", { name: "먼저 만나는 대표 유물" })).toBeVisible();
      // 전승 지도: 지도 그림은 저장소의 정적 SVG이고, 이름표가 전시실로 가는 링크다.
      const map = page.getByRole("region", { name: "전설이 전해진 곳" });
      await map.scrollIntoViewIfNeeded();
      await expect(map.getByRole("link")).toHaveCount(10);
      await expect(map.getByRole("link", { name: /한국 신화와 설화/ })).toHaveAttribute("href", "/artifacts?gallery=korean");
      await expect(map.locator("img")).toHaveJSProperty("complete", true);
    },
  },
  {
    name: "아카이브 목록",
    path: "/artifacts",
    snapshot: false,
    ready: async (page) => {
      await expect(page.getByRole("list", { name: "검색 결과" }).getByRole("listitem")).toHaveCount(24);
    },
  },
  {
    name: "사라진 유물 연재",
    path: "/lost",
    snapshot: false,
    ready: async (page) => {
      await expect(page.getByRole("list", { name: "연재 목록" }).getByRole("listitem")).toHaveCount(8);
    },
  },
  {
    name: "사라진 유물 한 회",
    path: "/lost/kusanagi",
    snapshot: false,
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1, name: "바다에 가라앉은 검" })).toBeVisible();
      await expect(page.getByRole("figure").getByRole("img")).toBeVisible();
    },
  },
  {
    name: "감정 의뢰 목록",
    path: "/appraisals",
    snapshot: false,
    ready: async (page) => {
      await expect(page.getByRole("list", { name: "감정 의뢰 목록" }).getByRole("listitem")).toHaveCount(8);
    },
  },
  {
    name: "감정 미션",
    path: "/appraisals/holy-grail",
    snapshot: false,
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1, name: "최후의 만찬의 잔" })).toBeVisible();
      await expect(page.getByRole("button", { name: "확대", exact: true })).toBeEnabled();
    },
  },
  {
    name: "이름 검색",
    path: "/artifacts?q=%EC%97%91%EC%8A%A4%EC%B9%BC%EB%A6%AC%EB%B2%84",
    snapshot: true,
    ready: async (page) => {
      await expect(page.getByRole("link", { name: "엑스칼리버", exact: true })).toBeVisible();
    },
  },
  {
    name: "주석 검색",
    path: "/artifacts?q=%EB%8D%A9%EA%B5%B4",
    snapshot: true,
    ready: async (page) => {
      const card = page.getByRole("link", { name: "성배", exact: true });
      await expect(card).toHaveAttribute("href", "/artifacts/holy-grail?note=2");
      await expect(card).toHaveAccessibleDescription("주석 02 · 포도 덩굴 속 인물");
    },
  },
  {
    name: "전시실 거르기",
    path: "/artifacts?gallery=korean",
    snapshot: true,
    ready: async (page) => {
      await expect(page.getByRole("radio", { name: "한국 신화와 설화" })).toBeChecked();
      await expect(page.getByRole("search").getByRole("status")).toHaveText(/^유물 \d+점$/);
    },
  },
  {
    name: "유물 상세 딥줌",
    path: "/artifacts/excalibur",
    snapshot: false,
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1, name: "엑스칼리버" })).toBeVisible();
      await expect(markers(page)).toHaveCount(4, { timeout: 20_000 });
      await waitForMarkersToSettle(page);
    },
  },
  {
    name: "나란히 보기(유물 두 점의 딥줌)",
    path: "/artifacts/excalibur",
    snapshot: false,
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1, name: "엑스칼리버" })).toBeVisible();
      await page.getByRole("button", { name: "나란히 보기" }).click();
      const dialog = page.getByRole("dialog", { name: "나란히 보기" });
      // 두 칸 모두 사진(딥줌 또는 대체 이미지)을 그린다.
      await expect(dialog.locator(".openseadragon-canvas")).toHaveCount(2, { timeout: 20_000 });
    },
  },
  {
    name: "주석 바로가기",
    path: "/artifacts/holy-grail?note=2",
    snapshot: false,
    ready: async (page) => {
      await expect(page.getByRole("button", { name: /포도 덩굴 속 인물/, pressed: true })).toBeVisible({ timeout: 20_000 });
      await waitForMarkersToSettle(page);
    },
  },
  {
    name: "없는 주소",
    path: "/no-such-page",
    snapshot: false,
    ready: (page) => expectNotFound(page),
  },
  {
    name: "영어판 첫 화면",
    path: "/en",
    snapshot: false,
    ready: async (page) => {
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.getByRole("heading", { name: "Start with the highlights" })).toBeVisible();
      await expect(page.getByRole("region", { name: "Where the legends were told" }).getByRole("link")).toHaveCount(10);
    },
  },
  {
    name: "영어판 아카이브",
    path: "/en/artifacts",
    snapshot: false,
    ready: async (page) => {
      await expect(page.getByRole("list", { name: "Search results" }).getByRole("listitem")).toHaveCount(24);
    },
  },
  {
    name: "영어판 유물 상세",
    path: "/en/artifacts/excalibur",
    snapshot: false,
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1, name: "Excalibur" })).toBeVisible();
      await expect(markers(page, "en")).toHaveCount(4, { timeout: 20_000 });
      await waitForMarkersToSettle(page);
    },
  },
  {
    name: "영어판 없는 주소",
    path: "/en/no-such-page",
    snapshot: false,
    ready: (page) => expectNotFound(page, "en"),
  },
];

const SERVERS = [
  { label: "외부 요청을 모두 막은 상태", baseURL: `http://localhost:${WEB_PORT}`, adminDown: false },
  { label: "관리 화면(공개 API·DB)이 꺼진 상태", baseURL: OFFLINE_WEB_URL, adminDown: true },
];

for (const server of SERVERS) {
  test.describe(`전시실: ${server.label}`, () => {
    test.use({ baseURL: server.baseURL });
    test.beforeEach(async ({ page }) => skipGate(page));

    for (const screen of WEB_SCREENS) {
      test(`${screen.name}(${screen.path})가 내용과 함께 열리고 접근성 위반이 없다`, async ({ page }) => {
        const external = await blockExternal(page);
        await page.goto(screen.path);
        await screen.ready(page);
        if (server.adminDown && screen.snapshot) {
          await expect(page.getByRole("status").filter({ hasText: /저장해 둔 사본|a copy stored on this site/ })).toBeVisible();
        }
        await expectNoBrokenImages(page);
        await expectNoA11yViolations(page);
        expect(external).toEqual([]);
      });
    }

    test("검색창에 입력하면 본문·주석까지 찾는다", async ({ page }) => {
      const external = await blockExternal(page);
      await page.goto("/artifacts");
      const searched = page.waitForResponse((r) => r.url().includes("/api/search?") && r.url().includes("q="));
      await page.getByRole("searchbox", { name: "검색" }).fill("토르");
      const response = await searched;
      expect(response.status()).toBe(200);
      expect(response.headers()["x-archive-snapshot"]).toBe(server.adminDown ? "1" : undefined);
      await expect(page.getByRole("link", { name: "묠니르" })).toBeVisible();
      // 불러오는 동안 흐리게 둔 결과(aria-busy)가 다시 또렷해진 뒤에 대비를 잰다.
      await expect(page.getByRole("list", { name: "검색 결과" })).toHaveAttribute("aria-busy", "false");
      await expectNoBrokenImages(page);
      await expectNoA11yViolations(page);
      expect(external).toEqual([]);
    });

    test("주석 안내 투어가 주석을 차례로 연다", async ({ page }) => {
      const external = await blockExternal(page);
      await page.goto("/artifacts/excalibur");
      await expect(markers(page)).toHaveCount(4, { timeout: 20_000 });
      await page.getByRole("button", { name: "안내 투어 재생" }).click();
      await expect(page.getByRole("button", { name: "투어 멈춤" })).toBeVisible();
      await expect(page.getByText("01 / 04")).toBeVisible();
      await page.getByRole("button", { name: "다음 주석" }).click();
      await expect(page.getByText("02 / 04")).toBeVisible();
      await expect(page.getByRole("button", { name: /십자형 코등이/, pressed: true })).toBeVisible();
      await page.getByRole("button", { name: "투어 멈춤" }).click();
      await waitForMarkersToSettle(page);
      await expectNoA11yViolations(page);
      expect(external).toEqual([]);
    });

    test("RSS 피드가 나온다", async ({ page }) => {
      const feed = await page.request.get("/feed.xml");
      expect(feed.ok()).toBe(true);
      expect(feed.headers()["content-type"]).toContain("application/rss+xml");
      expect((await feed.text()).match(/<item>/g)?.length ?? 0).toBeGreaterThanOrEqual(20);
    });
  });
}

test.describe("전시실: 관리 화면이 꺼지고 사본에도 없는 유물", () => {
  test.use({ baseURL: OFFLINE_WEB_URL });

  test("빈 화면 대신 제목과 안내, 사본으로 볼 수 있는 아카이브 링크를 보여 준다", async ({ page }) => {
    const external = await blockExternal(page);
    await skipGate(page);
    await page.goto("/artifacts/not-in-snapshot");
    await expect(page.getByRole("heading", { level: 1, name: "이 유물을 지금은 불러올 수 없습니다" })).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: "저장해 둔 사본으로 유물 300점" })).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole("link", { name: "사본으로 아카이브 보기" }).click();
    await expect(page).toHaveURL(/\/artifacts$/);
    await expect(page.getByRole("list", { name: "검색 결과" }).getByRole("listitem")).toHaveCount(24);
    expect(external).toEqual([]);
  });
});

test.describe("전시실: 이미지 저장소가 끊긴 상태", () => {
  test.beforeEach(async ({ page }) => skipGate(page));

  test("딥줌 타일만 끊기면 미리보기 사진으로 열고, 주석·투어를 그대로 쓴다", async ({ page }) => {
    await blockExternal(page);
    await blockTiles(page, /\.dzi$|_files\//);
    await page.goto("/artifacts/excalibur");
    await expect(page.getByRole("status").filter({ hasText: "미리보기 사진으로 보여 드립니다" })).toBeAttached({ timeout: 20_000 });
    await expect(markers(page)).toHaveCount(4, { timeout: 20_000 });
    await markers(page).nth(1).click();
    await expect(page.getByRole("button", { name: /십자형 코등이/, pressed: true })).toBeVisible();
    await waitForMarkersToSettle(page);
    await expectNoBrokenImages(page);
    await expectNoA11yViolations(page);
  });

  test("미리보기까지 모두 끊기면 흐린 저해상도 이미지로 그려 첫 화면·목록·상세가 비거나 깨지지 않는다", async ({ page }) => {
    await blockExternal(page);
    await blockTiles(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "먼저 만나는 대표 유물" })).toBeVisible();
    await expectNoBrokenImages(page);
    await page.goto("/artifacts");
    await expect(page.getByRole("list", { name: "검색 결과" }).getByRole("listitem")).toHaveCount(24);
    await expectNoBrokenImages(page);
    await expectNoA11yViolations(page);
    await page.goto("/artifacts/excalibur");
    await expect(markers(page)).toHaveCount(4, { timeout: 20_000 });
    await waitForMarkersToSettle(page);
    await expectNoBrokenImages(page);
    await expectNoA11yViolations(page);
  });
});

test.describe("디자인 시스템(Storybook): 외부 요청을 모두 막은 상태", () => {
  test("목록과 스토리가 외부 글꼴·자원 없이 그려진다", async ({ page }) => {
    const external = await blockExternal(page);
    await page.goto("/storybook/index.html");
    const root = page.frameLocator("#storybook-preview-iframe").locator("#storybook-root > *").first();
    await expect(root).toBeVisible({ timeout: 30_000 });
    await page.goto("/storybook/iframe.html?id=entities-artifactcard--default&viewMode=story");
    await expect(page.locator("#storybook-root > *").first()).toBeVisible({ timeout: 30_000 });
    await expectNoBrokenImages(page);
    expect(external).toEqual([]);
  });
});

test.describe("관리 화면: 외부 요청을 모두 막은 상태", () => {
  async function enterAsGuest(page: Page) {
    await page.goto(`${ADMIN_URL}/login`);
    const guest = page.getByRole("button", { name: "게스트로 둘러보기" });
    await expect(guest).toBeEnabled();
    await guest.click();
    await expect(page.getByRole("heading", { name: /게스트님, 반갑습니다/ })).toBeVisible();
  }

  test("로그인 화면이 내용과 함께 열리고 접근성 위반이 없다", async ({ page }) => {
    const external = await blockExternal(page);
    await page.goto(`${ADMIN_URL}/login`);
    await expect(page.getByRole("heading", { name: "Rizer Archive 관리" })).toBeVisible();
    // 하이드레이션 전에는 단추가 반투명한 비활성 상태라 전환이 끝난 뒤에 잰다.
    await expect(page.getByRole("button", { name: "게스트로 둘러보기" })).toBeEnabled();
    await page.waitForTimeout(500);
    await expectNoA11yViolations(page);
    expect(external).toEqual([]);
  });

  const GUEST_SCREENS = [
    {
      name: "대시보드",
      path: "/",
      ready: (page: Page) => expect(page.getByRole("heading", { name: /게스트님, 반갑습니다/ })).toBeVisible(),
    },
    {
      name: "유물 목록",
      path: "/artifacts",
      ready: (page: Page) => expect(page.getByRole("link", { name: "엑스칼리버" }).first()).toBeVisible(),
    },
    {
      name: "유물 편집",
      path: "/artifacts/art_excalibur",
      ready: (page: Page) => expect(page.getByRole("heading", { level: 1, name: "엑스칼리버" })).toBeVisible(),
    },
    {
      name: "주석 편집기",
      path: "/artifacts/art_excalibur/annotations",
      ready: (page: Page) => expect(page.locator(".openseadragon-canvas")).toBeVisible(),
    },
  ];

  for (const screen of GUEST_SCREENS) {
    test(`게스트로 ${screen.name}를 내용과 함께 본다`, async ({ page }) => {
      const external = await blockExternal(page);
      await enterAsGuest(page);
      await page.goto(`${ADMIN_URL}${screen.path}`);
      await screen.ready(page);
      await expectNoBrokenImages(page);
      await expectNoA11yViolations(page);
      expect(external).toEqual([]);
    });
  }

  test("타일을 내보내는 공개 사이트에 닿지 못해도 목록 사진이 깨지지 않고, 주석 편집기는 이유를 알린다", async ({ page }) => {
    await blockExternal(page);
    await blockTiles(page);
    await enterAsGuest(page);
    await page.goto(`${ADMIN_URL}/artifacts`);
    await expect(page.getByRole("link", { name: "엑스칼리버" }).first()).toBeVisible();
    await expectNoBrokenImages(page);
    await page.goto(`${ADMIN_URL}/artifacts/art_excalibur`);
    await expect(page.getByRole("heading", { level: 1, name: "엑스칼리버" })).toBeVisible();
    await expectNoBrokenImages(page);
    await page.goto(`${ADMIN_URL}/artifacts/art_excalibur/annotations`);
    await expect(page.getByRole("alert").filter({ hasText: "딥줌 타일을 불러오지 못해" })).toBeVisible({ timeout: 20_000 });
    await expectNoA11yViolations(page);
  });
});

test.describe("관리 화면: 운영 DB(PostgreSQL)가 끊긴 상태", () => {
  const NOTICE = "데이터베이스에 연결할 수 없어 저장해 둔 사본을 읽기 전용으로 보여 줍니다";
  const REASON = /데이터베이스에 연결할 수 없어 지금은 저장·삭제할 수 없습니다/;
  // 서버가 처음 데모 모드로 열 때 메모리 DB에 시드(유물 300점)를 넣는다. 그 첫 요청만 오래 걸릴 수 있어 넉넉히 기다린다.
  const FIRST = { timeout: 30_000 };
  test.describe.configure({ timeout: 90_000 });

  test("로그인 화면이 읽기 전용 데모 모드를 알리고, 큐레이터 로그인은 끄고 게스트 입장은 된다", async ({ page }) => {
    const external = await blockExternal(page);
    await page.goto(`${DB_DOWN_ADMIN_URL}/login`);
    await expect(page.getByRole("status").filter({ hasText: NOTICE })).toBeVisible(FIRST);
    await expect(page.getByRole("button", { name: "로그인" })).toBeDisabled();
    await expect(page.getByText(/큐레이터 로그인은 잠시 쓸 수 없습니다/)).toBeVisible();
    const guest = page.getByRole("button", { name: "게스트로 둘러보기" });
    await expect(guest).toBeEnabled();
    await page.waitForTimeout(500);
    await expectNoA11yViolations(page);
    await guest.click();
    await expect(page.getByRole("heading", { name: /게스트님, 반갑습니다/ })).toBeVisible(FIRST);
    await expect(page.getByRole("status").filter({ hasText: NOTICE })).toBeVisible();
    await expectNoA11yViolations(page);
    expect(external).toEqual([]);
  });

  test("게스트로 목록·상세·주석을 보고, 저장·삭제는 꺼져 있으며 이유를 알린다", async ({ page }) => {
    const external = await blockExternal(page);
    await page.goto(`${DB_DOWN_ADMIN_URL}/login`);
    await page.getByRole("button", { name: "게스트로 둘러보기" }).click();
    await expect(page.getByRole("heading", { name: /게스트님, 반갑습니다/ })).toBeVisible(FIRST);

    // 목록: 전시실 사본과 같은 시드 유물 300점
    await page.goto(`${DB_DOWN_ADMIN_URL}/artifacts`);
    await expect(page.getByText("전설 속 유물 300점")).toBeVisible();
    await expect(page.getByRole("link", { name: "엑스칼리버" }).first()).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: NOTICE })).toBeVisible();
    await expectNoBrokenImages(page);
    await expectNoA11yViolations(page);

    // 상세: 저장·삭제 단추가 꺼져 있고 이유 문구와 이어져 있다
    await page.goto(`${DB_DOWN_ADMIN_URL}/artifacts/art_excalibur`);
    await expect(page.getByRole("heading", { level: 1, name: "엑스칼리버" })).toBeVisible();
    for (const name of ["저장", "삭제"]) {
      const button = page.getByRole("button", { name, exact: true });
      await expect(button).toBeDisabled();
      await expect(button).toHaveAccessibleDescription(REASON);
    }
    await expectNoBrokenImages(page);
    await expectNoA11yViolations(page);

    // 주석: 목록을 읽을 수 있고, 저장은 꺼져 있다
    await page.goto(`${DB_DOWN_ADMIN_URL}/artifacts/art_excalibur/annotations`);
    await expect(page.locator(".openseadragon-canvas")).toBeVisible();
    await expect(page.getByRole("heading", { name: /^주석/ })).toBeVisible();
    await expect(page.getByLabel("제목").first()).toHaveValue(/.+/);
    const save = page.getByRole("button", { name: "저장", exact: true });
    await expect(save).toBeDisabled();
    await expect(save).toHaveAccessibleDescription(REASON);
    await expectNoA11yViolations(page);
    expect(external).toEqual([]);
  });

  test("공개 API는 지금처럼 실패해 전시실이 자기 사본으로 대신한다(데모 DB를 내보내지 않음)", async ({ request }) => {
    const res = await request.get(`${DB_DOWN_ADMIN_URL}/api/public/artifacts`);
    expect(res.ok()).toBe(false);
  });
});
