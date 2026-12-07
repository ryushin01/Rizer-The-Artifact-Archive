import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { ADMIN_URL, CURATOR, DB_DOWN_ADMIN_URL } from "./env";

/** 입장 화면을 건너뛴다(같은 탭에서 이미 지나간 것처럼). */
export async function skipGate(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem("rizer:gate", "1"));
}

/** axe 자동 검사. 위반이 있으면 실패한다(KWCAG를 모두 보장하지는 않는다). */
export async function expectNoA11yViolations(page: Page) {
  // 흐려졌다 돌아오는 전환(검색 결과의 투명도 등) 도중에 재면 명도 대비가 낮게 나온다. 끝이 있는 애니메이션은 끝나기를 기다린다.
  await page.evaluate(() => {
    const finite = document
      .getAnimations()
      .filter((a) => Number.isFinite(Number(a.effect?.getComputedTiming().endTime)) && a.playState === "running");
    return Promise.race([
      Promise.all(finite.map((a) => a.finished.catch(() => undefined))),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
  });
  const axe = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]);
  // 관리 화면 개편은 레퍼런스 색을 그대로 쓰라는 사용자 지시로 글자 대비 규칙만 끈다(1.4.0). 다른 규칙은 그대로 검사한다.
  // 운영 DB가 끊긴 관리 화면(DB_DOWN_ADMIN_URL)도 같은 관리 화면 빌드다.
  if ([ADMIN_URL, DB_DOWN_ADMIN_URL].some((url) => page.url().startsWith(url))) axe.disableRules(["color-contrast"]);
  const result = await axe.analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

/** 없는 유물 화면. 스트리밍 중에 notFound가 나오면 상태 코드는 200이지만 404 화면과 noindex가 나온다. */
export async function expectNotFound(page: Page, locale: "ko" | "en" = "ko") {
  await expect(page.getByRole("heading", { name: /Lost Relic/ })).toBeVisible();
  // 라우트 그룹의 not-found는 프레임워크가 같은 meta를 두 번 넣을 수 있다. 값은 같으므로 첫 번째만 본다.
  await expect(page.locator('head meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  // 화면 제목으로도 404임을 알 수 있어야 한다(KWCAG 6.4.2).
  await expect(page).toHaveTitle(locale === "en" ? /^Page not found/ : /^페이지를 찾을 수 없습니다/);
  await expect(page.locator("title")).toHaveCount(1);
}

export async function loginAsCurator(page: Page) {
  await page.goto(`${ADMIN_URL}/login`);
  await page.getByLabel("이메일").fill(CURATOR.email);
  await page.getByLabel("비밀번호").fill(CURATOR.password);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page.getByRole("heading", { name: /반갑습니다/ })).toBeVisible();
}

/** 관리 화면에서 새 유물(비공개)을 만든다. 만들면 편집 화면으로 옮겨 간다. */
export async function createArtifact(page: Page, { slug, title }: { slug: string; title: string }) {
  await page.goto(`${ADMIN_URL}/artifacts/new`);
  const fill = (label: string | RegExp, value: string) => page.getByLabel(label, { exact: typeof label === "string" }).fill(value);
  await fill("이름", title);
  await fill("원어 이름", "Sword of Trial");
  await fill("주소", slug);
  await fill("첫 기록 연도", "1200");
  await fill("첫 기록 문헌", "E2E 문헌");
  await fill("권능", "테스트를 통과시킨다.");
  await fill("요약", "E2E에서 만든 유물입니다.");
  await fill("본문", "첫 문단.\n\n둘째 문단.");
  await fill("이미지 설명(대체 텍스트)", "검은 점 하나");
  await fill("소장품 번호", "0");
  await fill("사진 속 소장품 이름", "Test object");
  await fill("소장품 페이지", "https://example.com/object");
  await fill("원본 이미지 주소", "https://example.com/object.jpg");
  await page.getByRole("button", { name: "만들기" }).click();
  await expect(page.getByText("유물을 만들었습니다")).toBeVisible();
}

/** 딥줌 뷰어의 주석 번호 버튼이 20프레임 동안 조금도 움직이지 않을 때까지 기다린다(감속하는 끝부분까지). */
export async function waitForMarkersToSettle(page: Page) {
  // 번호가 하나도 없으면 아래 검사가 그냥 통과하므로 먼저 확인한다.
  // 도구 막대·미니맵에 가린 번호는 뷰어가 일부러 숨기므로(data-covered) 가려지지 않은 번호 하나를 기다린다.
  // 주석으로 확대하면 1번이 도구 막대 밑에 깔릴 수 있어, "첫 번째 번호"를 기다리면 흔들렸다.
  await expect(page.locator('.rz-marker:not([data-covered="true"])').first()).toBeVisible();
  await page.waitForFunction(
    () =>
      new Promise<boolean>((resolve) => {
        const read = () =>
          [...document.querySelectorAll(".rz-marker")]
            .map((m) => {
              const r = m.getBoundingClientRect();
              return `${r.x.toFixed(2)},${r.y.toFixed(2)}`;
            })
            .join("|");
        const start = read();
        let frames = 0;
        const check = () => {
          if (read() !== start) return resolve(false);
          if (++frames >= 20) return resolve(true);
          requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
      }),
    undefined,
    { polling: 100 },
  );
}

/**
 * 화면의 사진이 하나도 깨져 있지 않은지 본다. 받지 못한 사진은 미리보기 → LQIP(데이터 URI)로 바꿔 그리므로,
 * 다 받은(complete) 사진은 모두 실제 크기가 있어야 한다. 바꿔 그리는 데 시간이 걸려 몇 번 다시 잰다.
 */
export async function expectNoBrokenImages(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.images]
          .filter((img) => img.getAttribute("src") && img.complete && img.naturalWidth === 0)
          .map((img) => img.currentSrc || img.src),
      ),
    )
    .toEqual([]);
}
