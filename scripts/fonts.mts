// 두 앱의 글꼴 CSS(@font-face)를 Fontsource 패키지에서 만든다. 인터넷 없이 빌드되도록 글꼴 파일은 node_modules에서 읽는다.
//
//   node scripts/fonts.mts          apps/web/src/_app/styles/fonts.css, apps/admin/src/_app/styles/fonts.css 다시 쓰기
//   node scripts/fonts.mts --check  다시 만든 결과가 저장소의 파일과 다르면 실패(단위 테스트가 부름)
//
// - 예전 next/font/google과 같은 결과를 냅니다: 같은 글꼴 이름·굵기·font-display: swap·unicode-range 조각(한글은 약 90조각씩)으로,
//   화면에 쓰인 글자의 조각만 받습니다. Fontsource의 CSS는 woff 대체 주소까지 담아 CSS 예산(96 kB)을 넘기므로 woff2만 남깁니다.
// - 레이아웃 이동(CLS)을 막는 대체 글꼴(… Fallback)의 지표는 next/font/google이 만들던 값을 그대로 옮겼습니다(1.5.3 빌드 결과).
// - 미리 받는(preload) 라틴 조각(UnifrakturCook, 관리 화면의 Bricolage Grotesque·Geist Mono)은 각 앱의 root-layout.tsx에서
//   next/font/local로 불러오므로 여기서는 뺍니다. 그 나머지 조각만 같은 글꼴 이름으로 이어 붙입니다.
//   next/font/local은 대체 글꼴 지표를 파일에서 다시 재(값이 달라짐) 끄고(adjustFontFallback: false), 글꼴 변수도 여기서 넣습니다
//   (next/font/local의 변수는 글꼴 이름 대신 상수 이름을 담습니다).
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(import.meta.dirname, "..");

type Font = {
  /** Fontsource 패키지 이름 */
  pkg: string;
  /** 읽을 CSS(굵기별 파일, 가변 글꼴은 index.css) */
  css: string[];
  /** 내보낼 글꼴 이름(Google Fonts와 같게, 가변 글꼴의 "… Variable"을 뗀다) */
  family: string;
  /** 이 파일 이름의 조각은 next/font/local이 맡으므로 뺀다 */
  skip?: RegExp;
  /** 기울임꼴은 쓰지 않는다(Google Fonts에서도 받지 않던 것) */
  normalOnly?: boolean;
};

type Fallback = { family: string; local: string; ascent: string; descent: string; lineGap: string; sizeAdjust: string };

type Target = {
  app: "web" | "admin";
  fonts: Font[];
  fallbacks: Fallback[];
  /** 글꼴 변수: html에 이 클래스를 붙인 곳에서만 쓴다(Storybook 미리보기에는 붙이지 않아 예전처럼 시스템 글꼴로 그린다) */
  variables: { className: string; vars: Record<string, string> }[];
};

const TARGETS: Target[] = [
  {
    app: "web",
    fonts: [
      { pkg: "@fontsource/song-myung", css: ["400.css"], family: "Song Myung" },
      { pkg: "@fontsource/nanum-myeongjo", css: ["400.css", "700.css", "800.css"], family: "Nanum Myeongjo" },
      { pkg: "@fontsource/cormorant-garamond", css: ["400.css", "700.css"], family: "Cormorant Garamond" },
      { pkg: "@fontsource/nanum-gothic-coding", css: ["400.css", "700.css"], family: "Nanum Gothic Coding" },
    ],
    fallbacks: [
      { family: "UnifrakturCook", local: "Arial", ascent: "120.59%", descent: "32.58%", lineGap: "0.0%", sizeAdjust: "85.43%" },
      { family: "Song Myung", local: "Times New Roman", ascent: "77.77%", descent: "13.94%", lineGap: "22.93%", sizeAdjust: "109.05%" },
      { family: "Nanum Myeongjo", local: "Times New Roman", ascent: "84.11%", descent: "21.07%", lineGap: "0.0%", sizeAdjust: "109.38%" },
      { family: "Cormorant Garamond", local: "Times New Roman", ascent: "95.27%", descent: "29.59%", lineGap: "0.0%", sizeAdjust: "96.98%" },
      { family: "Nanum Gothic Coding", local: "Arial", ascent: "71.33%", descent: "17.83%", lineGap: "0.0%", sizeAdjust: "112.16%" },
    ],
    variables: [
      {
        className: "rizer-fonts",
        vars: {
          "--font-display-en": "UnifrakturCook",
          "--font-display-ko": "Song Myung",           "--font-body": "Nanum Myeongjo",
          "--font-mono": "Nanum Gothic Coding",
        },
      },
      // 영어판 html에만 붙인다. 한국어판에서는 이 글꼴을 받지 않는다.
      { className: "rizer-fonts-en", vars: { "--font-body-en": "Cormorant Garamond" } },
    ],
  },
  {
    app: "admin",
    fonts: [
      { pkg: "@fontsource-variable/bricolage-grotesque", css: ["index.css"], family: "Bricolage Grotesque", skip: /-latin-wght-normal\./ },
      { pkg: "@fontsource-variable/geist-mono", css: ["index.css"], family: "Geist Mono", skip: /-latin-wght-normal\./, normalOnly: true },
    ],
    fallbacks: [
      { family: "Bricolage Grotesque", local: "Arial", ascent: "88.21%", descent: "25.61%", lineGap: "0.0%", sizeAdjust: "105.43%" },
      { family: "Geist Mono", local: "Arial", ascent: "74.67%", descent: "21.92%", lineGap: "0.0%", sizeAdjust: "134.59%" },
    ],
    variables: [
      { className: "rizer-admin-fonts", vars: { "--font-bricolage": "Bricolage Grotesque", "--font-geist-mono": "Geist Mono" } },
    ],
  },
];

/** CSS 파일 위치(apps/<앱>/src/_app/styles)에서 앱의 node_modules까지. Turbopack과 Storybook(Vite)이 똑같이 찾는다. */
const TO_MODULES = "../../../node_modules";

function faces(app: Target["app"], font: Font): string[] {
  const out: string[] = [];
  for (const file of font.css) {
    const css = readFileSync(path.join(ROOT, "apps", app, "node_modules", font.pkg, file), "utf8").replace(/\r/g, "");
    for (const match of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
      const body = match[1] ?? "";
      const prop = (name: string) => body.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim() ?? "";
      const woff2 = body.match(/url\(\.\/files\/([^)]+\.woff2)\)/)?.[1];
      if (!woff2) throw new Error(`${font.pkg}/${file}: woff2 주소가 없습니다`);
      if (font.skip?.test(woff2)) continue;
      const style = prop("font-style");
      if (font.normalOnly && style !== "normal") continue;
      const format = woff2.includes("-wght-") ? "woff2-variations" : "woff2";
      out.push(
        `@font-face{font-family:"${font.family}";font-style:${style};font-weight:${prop("font-weight")};font-display:${prop("font-display")};` +
          `src:url(${TO_MODULES}/${font.pkg}/files/${woff2}) format("${format}");unicode-range:${prop("unicode-range")}}`,
      );
    }
  }
  return out;
}

function render(target: Target): string {
  const lines = [
    "/* 생성 파일입니다. 손으로 고치지 말고 scripts/fonts.mts를 고친 뒤 `node scripts/fonts.mts`로 다시 만듭니다. */",
    "/* 글꼴: Fontsource(SIL Open Font License 1.1). 출처는 README의 \"출처\"를 봅니다. */",
    ...target.fonts.flatMap((font) => faces(target.app, font)),
    ...target.fallbacks.map(
      (f) =>
        `@font-face{font-family:"${f.family} Fallback";src:local("${f.local}");ascent-override:${f.ascent};descent-override:${f.descent};line-gap-override:${f.lineGap};size-adjust:${f.sizeAdjust}}`,
    ),
    ...target.variables.map(
      ({ className, vars }) =>
        `.${className}{${Object.entries(vars)
          .map(([name, family]) => `${name}:"${family}", "${family} Fallback"`)
          .join(";")}}`,
    ),
  ];
  return `${lines.join("\n")}\n`;
}

const check = process.argv.includes("--check");
let stale = false;
for (const target of TARGETS) {
  const file = path.join(ROOT, "apps", target.app, "src", "_app", "styles", "fonts.css");
  const next = render(target);
  if (check) {
    let current = "";
    try {
      current = readFileSync(file, "utf8");
    } catch {
      // 없으면 아래에서 다르다고 알린다.
    }
    if (current !== next) {
      console.error(`${path.relative(ROOT, file)}가 Fontsource 패키지와 다릅니다. node scripts/fonts.mts로 다시 만듭니다.`);
      stale = true;
    }
  } else {
    writeFileSync(file, next);
    console.log(`${path.relative(ROOT, file)}: @font-face ${next.match(/@font-face/g)?.length ?? 0}개`);
  }
}
if (stale) process.exit(1);
