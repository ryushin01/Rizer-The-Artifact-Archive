import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = path.join(import.meta.dirname, "../../../../..");
const STYLES = {
  web: path.join(ROOT, "apps/web/src/_app/styles/fonts.css"),
  admin: path.join(ROOT, "apps/admin/src/_app/styles/fonts.css"),
};

/** 글꼴 CSS(scripts/fonts.mts가 만듦)가 인터넷 없이 빌드·표시되는지 본다. */
describe("글꼴 CSS", () => {
  it("Fontsource 패키지에서 다시 만든 결과와 같다", () => {
    const result = spawnSync(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "scripts/fonts.mts", "--check"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });

  for (const [app, file] of Object.entries(STYLES)) {
    it(`${app}: 바깥 주소가 없고, 가리키는 글꼴 파일이 모두 저장소(node_modules)에 있다`, () => {
      const css = readFileSync(file, "utf8");
      expect(css).not.toMatch(/https?:\/\//);
      const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((match) => match[1] ?? "");
      expect(urls.length).toBeGreaterThan(0);
      expect(urls.filter((url) => !url.endsWith(".woff2") || !existsSync(path.join(path.dirname(file), url)))).toEqual([]);
    });
  }

  it("전시실: 예전 Google Fonts와 같은 글꼴·굵기·조각 수, font-display: swap, 대체 글꼴을 낸다", () => {
    const css = readFileSync(STYLES.web, "utf8");
    const count = (family: string, weight: string) =>
      css.split("\n").filter((line) => line.includes(`font-family:"${family}";`) && line.includes(`font-weight:${weight};`)).length;
    // 1.5.3(next/font/google) 빌드의 @font-face 수. 한글 글꼴은 unicode-range 조각으로 나뉜다.
    expect(count("Song Myung", "400")).toBe(89);
    for (const weight of ["400", "700", "800"]) expect(count("Nanum Myeongjo", weight)).toBe(92);
    for (const weight of ["400", "700"]) expect(count("Nanum Gothic Coding", weight)).toBe(93);
    for (const weight of ["400", "700"]) expect(count("Cormorant Garamond", weight)).toBe(5);
    expect(css).not.toMatch(/font-display:(?!swap)/);
    for (const family of ["UnifrakturCook", "Song Myung", "Nanum Myeongjo", "Cormorant Garamond", "Nanum Gothic Coding"]) {
      expect(css).toContain(`font-family:"${family} Fallback"`);
    }
  });
});
