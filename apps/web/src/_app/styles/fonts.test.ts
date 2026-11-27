import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = path.join(import.meta.dirname, "../../../../..");
const WEB_CSS = path.join(ROOT, "apps/web/src/_app/styles/fonts.css");

/** 글꼴 CSS와 파일(scripts/fonts.mts가 저장소에 받아 둠)이 인터넷 없이 빌드·표시되는지 본다. */
describe("글꼴", () => {
  it("두 앱의 fonts.css가 저장소 안 파일만 가리키고, 라이선스·미리 받는 조각·대체 글꼴이 빠짐없다", () => {
    const result = spawnSync(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "scripts/fonts.mts"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });

  it("전시실: 예전 Google Fonts와 같은 글꼴·굵기·조각 수, font-display: swap을 낸다", () => {
    const css = readFileSync(WEB_CSS, "utf8");
    const count = (family: string, weight: string) =>
      css.split("\n").filter((line) => line.includes(`font-family:"${family}";`) && line.includes(`font-weight:${weight};`)).length;
    // 1.5.3(next/font/google) 빌드의 @font-face 수. 한글 글꼴은 unicode-range 조각으로 나뉜다.
    expect(count("Song Myung", "400")).toBe(89);
    for (const weight of ["400", "700", "800"]) expect(count("Nanum Myeongjo", weight)).toBe(92);
    for (const weight of ["400", "700"]) expect(count("Nanum Gothic Coding", weight)).toBe(93);
    for (const weight of ["400", "700"]) expect(count("Cormorant Garamond", weight)).toBe(5);
    expect(css).not.toMatch(/font-display:(?!swap)/);
  });
});
