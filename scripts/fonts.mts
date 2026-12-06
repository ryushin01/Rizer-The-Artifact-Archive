// 두 앱의 글꼴 파일(woff2)과 @font-face CSS를 저장소에 둔다. 빌드할 때도, 방문할 때도 바깥에 요청하지 않게 한다.
//
//   node scripts/fonts.mts --download  Google Fonts에서 받아 apps/<앱>/src/_app/fonts/와 styles/fonts.css를 다시 쓴다(인터넷 필요, 글꼴을 바꿀 때만)
//   node scripts/fonts.mts             저장소의 fonts.css와 글꼴 파일이 아래 목록과 맞는지만 본다(인터넷 없이, 단위 테스트가 부름)
//
// - 1.5.3까지 next/font/google이 빌드할 때마다 받던 것과 같은 요청(같은 주소·User-Agent)으로 같은 파일을 받는다.
//   그래서 글꼴 이름·굵기·font-display: swap·unicode-range 조각(한글은 약 90조각씩)·파일 크기가 예전과 같다.
//   (Fontsource 패키지의 한글 조각은 40~65% 커서 첫 화면 Lighthouse 성능이 기준 아래로 떨어져 쓰지 않는다.)
// - 레이아웃 이동(CLS)을 막는 대체 글꼴(… Fallback)의 지표는 next/font/google이 만들던 값을 그대로 옮겼다(1.5.3 빌드 결과).
// - 미리 받는(preload) 라틴 조각(UnifrakturCook, 관리 화면의 Bricolage Grotesque·Geist Mono)은 각 앱의 root-layout.tsx에서
//   next/font/local로 불러오므로 fonts.css에서는 뺀다. 그 나머지 조각만 같은 글꼴 이름으로 이어 붙인다.
//   next/font/local은 대체 글꼴 지표를 파일에서 다시 재(값이 달라짐) 끄고(adjustFontFallback: false), 글꼴 변수도 fonts.css에서 넣는다
//   (next/font/local의 변수는 글꼴 이름 대신 상수 이름을 담는다).
// - 라이선스: 모두 SIL Open Font License 1.1. 글꼴마다 fonts/<글꼴>/OFL.txt를 함께 둔다.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(import.meta.dirname, "..");
// next/font/google(16.4)과 같은 User-Agent. Google Fonts는 User-Agent에 따라 파일 형식(woff2)과 내용을 고른다.
const USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36";

type Font = {
  family: string;
  /** css2 주소의 family 값(next/font/google이 만들던 것과 같게) */
  query: string;
  /** 저장소 폴더 이름 */
  dir: string;
  /** next/font/local이 맡는 조각(미리 받기). fonts.css에서 뺀다. */
  preload?: string;
};

type Fallback = { family: string; local: string; ascent: string; descent: string; lineGap: string; sizeAdjust: string };

type Target = {
  app: "web" | "admin";
  fonts: Font[];
  fallbacks: Fallback[];
  /** Google Fonts가 아니라 저장소에 직접 둔 한글 글꼴(눈누 등, OFL 확인됨). --download는 건드리지 않는다. 한글 글자에만 쓴다. */
  localFonts?: { family: string; dir: string; faces: { file: string; weight: number }[] }[];
  /** 글꼴 변수: html에 이 클래스를 붙인 곳에서만 쓴다(Storybook 미리보기에는 붙이지 않아 예전처럼 시스템 글꼴로 그린다) */
  variables: { className: string; vars: Record<string, string> }[];
};

const TARGETS: Target[] = [
  {
    app: "web",
    fonts: [
      { family: "UnifrakturCook", query: "UnifrakturCook:wght@700", dir: "unifrakturcook", preload: "latin" },
      { family: "Song Myung", query: "Song+Myung:wght@400", dir: "song-myung" },
      { family: "Nanum Myeongjo", query: "Nanum+Myeongjo:wght@400;700;800", dir: "nanum-myeongjo" },
      { family: "Cormorant Garamond", query: "Cormorant+Garamond:wght@400;700", dir: "cormorant-garamond" },
      { family: "Nanum Gothic Coding", query: "Nanum+Gothic+Coding:wght@400;700", dir: "nanum-gothic-coding" },
    ],
    fallbacks: [
      { family: "UnifrakturCook", local: "Arial", ascent: "120.59%", descent: "32.58%", lineGap: "0.0%", sizeAdjust: "85.43%" },
      { family: "Song Myung", local: "Times New Roman", ascent: "77.77%", descent: "13.94%", lineGap: "22.93%", sizeAdjust: "109.05%" },
      { family: "Nanum Myeongjo", local: "Times New Roman", ascent: "84.11%", descent: "21.07%", lineGap: "0.0%", sizeAdjust: "109.38%" },
      {
        family: "Cormorant Garamond",
        local: "Times New Roman",
        ascent: "95.27%",
        descent: "29.59%",
        lineGap: "0.0%",
        sizeAdjust: "96.98%",
      },
      { family: "Nanum Gothic Coding", local: "Arial", ascent: "71.33%", descent: "17.83%", lineGap: "0.0%", sizeAdjust: "112.16%" },
    ],
    variables: [
      {
        className: "rizer-fonts",
        vars: {
          "--font-display-en": "UnifrakturCook",
          "--font-display-ko": "Song Myung",
          "--font-body": "Nanum Myeongjo",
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
      { family: "Bricolage Grotesque", query: "Bricolage+Grotesque:wght@200..800", dir: "bricolage-grotesque", preload: "latin" },
      { family: "Geist Mono", query: "Geist+Mono:wght@100..900", dir: "geist-mono", preload: "latin" },
    ],
    fallbacks: [
      { family: "Bricolage Grotesque", local: "Arial", ascent: "88.21%", descent: "25.61%", lineGap: "0.0%", sizeAdjust: "105.43%" },
      { family: "Geist Mono", local: "Arial", ascent: "74.67%", descent: "21.92%", lineGap: "0.0%", sizeAdjust: "134.59%" },
    ],
    // 오아고딕((주)오아, 눈누): 한글만. 영문은 Bricolage Grotesque 그대로.
    localFonts: [
      {
        family: "OA Gothic",
        dir: "oa-gothic",
        faces: [
          { file: "OAGothic-Medium.woff2", weight: 500 },
          { file: "OAGothic-ExtraBold.woff2", weight: 800 },
        ],
      },
    ],
    variables: [{ className: "rizer-admin-fonts", vars: { "--font-bricolage": "Bricolage Grotesque", "--font-geist-mono": "Geist Mono" } }],
  },
];

const fontsDir = (app: Target["app"]) => path.join(ROOT, "apps", app, "src", "_app", "fonts");
const cssFile = (app: Target["app"]) => path.join(ROOT, "apps", app, "src", "_app", "styles", "fonts.css");

type Face = { name: string; weight: string; descriptors: string; url: string };

/** Google Fonts CSS를 면(@font-face)으로 나눈다. 조각 이름은 주석(latin 등)이나 파일 주소의 번호(….12.woff2)에서 딴다. */
function parseGoogleCss(css: string): Face[] {
  const faces: Face[] = [];
  let index = 0;
  for (const match of css.matchAll(/(?:\/\*\s*([^*]+?)\s*\*\/\s*)?@font-face\s*\{([^}]*)\}/g)) {
    const body = match[2] ?? "";
    const url = body.match(/src:\s*url\(([^)]+)\)/)?.[1];
    const weight = body.match(/font-weight:\s*([^;]+);/)?.[1]?.trim();
    if (!url || !weight) throw new Error(`알 수 없는 @font-face: ${body}`);
    const name = match[1]?.replace(/[^a-z0-9-]+/gi, "-") ?? url.match(/\.(\d+)\.woff2$/)?.[1] ?? String(index);
    index += 1;
    const descriptors = body
      .split(";")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("src:") && !line.startsWith("font-family:"))
      .map((line) => line.replace(/:\s+/, ":").replace(/,\s+/g, ","))
      .join(";");
    faces.push({ name, weight: weight.replace(/\s+/g, "-"), descriptors, url });
  }
  return faces;
}

const fileName = (font: Font, face: Face) => `${font.dir}-${face.weight}-${face.name}.woff2`;

const HANGUL = "U+1100-11FF,U+3130-318F,U+A960-A97F,U+AC00-D7A3,U+D7B0-D7FF";

function renderCss(target: Target, facesOf: Map<string, Face[]>): string {
  const lines = [
    "/* 생성 파일입니다. 손으로 고치지 말고 scripts/fonts.mts를 고친 뒤 `node scripts/fonts.mts --download`로 다시 만듭니다. */",
    '/* 글꼴: Google Fonts(SIL Open Font License 1.1). 라이선스는 ../fonts/<글꼴>/OFL.txt, 출처는 README의 "출처"를 봅니다. */',
  ];
  for (const font of target.fonts) {
    for (const face of facesOf.get(font.dir) ?? []) {
      if (face.name === font.preload) continue;
      lines.push(
        `@font-face{font-family:"${font.family}";src:url(../fonts/${font.dir}/${fileName(font, face)}) format("woff2");${face.descriptors}}`,
      );
    }
  }
  for (const font of target.localFonts ?? []) {
    for (const face of font.faces) {
      lines.push(
        `@font-face{font-family:"${font.family}";src:url(../fonts/${font.dir}/${face.file}) format("woff2");font-style:normal;font-weight:${face.weight};font-display:swap;unicode-range:${HANGUL}}`,
      );
    }
  }
  for (const f of target.fallbacks) {
    lines.push(
      `@font-face{font-family:"${f.family} Fallback";src:local("${f.local}");ascent-override:${f.ascent};descent-override:${f.descent};line-gap-override:${f.lineGap};size-adjust:${f.sizeAdjust}}`,
    );
  }
  for (const { className, vars } of target.variables) {
    const body = Object.entries(vars)
      .map(([name, family]) => `${name}:"${family}", "${family} Fallback"`)
      .join(";");
    lines.push(`.${className}{${body}}`);
  }
  return `${lines.join("\n")}\n`;
}

async function fetchOk(url: string): Promise<Response> {
  const res = await fetch(url, { headers: { "user-agent": USER_AGENT } });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res;
}

async function download() {
  for (const target of TARGETS) {
    const facesOf = new Map<string, Face[]>();
    for (const font of target.fonts) {
      const css = await (await fetchOk(`https://fonts.googleapis.com/css2?family=${font.query}&display=swap`)).text();
      const faces = parseGoogleCss(css);
      const dir = path.join(fontsDir(target.app), font.dir);
      // 라이선스 파일만 남기고 예전 조각을 지운다(조각 수가 바뀌어도 남는 파일이 없게).
      if (existsSync(dir)) for (const file of readdirSync(dir)) if (file.endsWith(".woff2")) rmSync(path.join(dir, file));
      mkdirSync(dir, { recursive: true });
      for (const face of faces) {
        writeFileSync(path.join(dir, fileName(font, face)), Buffer.from(await (await fetchOk(face.url)).arrayBuffer()));
      }
      facesOf.set(font.dir, faces);
      console.log(`${target.app} ${font.family}: 조각 ${faces.length}개`);
    }
    writeFileSync(cssFile(target.app), renderCss(target, facesOf));
  }
}

/** 인터넷 없이: fonts.css가 가리키는 파일이 모두 있고, 목록의 글꼴·라이선스·미리 받는 파일이 빠짐없는지 본다. */
function check(): string[] {
  const problems: string[] = [];
  for (const target of TARGETS) {
    const file = cssFile(target.app);
    const css = existsSync(file) ? readFileSync(file, "utf8") : "";
    if (/https?:\/\//.test(css)) problems.push(`${target.app}: fonts.css에 바깥 주소가 있습니다`);
    for (const [, url] of css.matchAll(/url\(([^)]+)\)/g)) {
      if (!url || !existsSync(path.join(path.dirname(file), url))) problems.push(`${target.app}: 없는 글꼴 파일 ${url}`);
    }
    for (const font of target.localFonts ?? []) {
      const dir = path.join(fontsDir(target.app), font.dir);
      if (!existsSync(path.join(dir, "OFL.txt"))) problems.push(`${target.app}: ${font.dir}/OFL.txt가 없습니다`);
      if (!css.includes(`font-family:"${font.family}";`)) problems.push(`${target.app}: ${font.family} @font-face가 없습니다`);
    }
    for (const font of target.fonts) {
      const dir = path.join(fontsDir(target.app), font.dir);
      if (!existsSync(path.join(dir, "OFL.txt"))) problems.push(`${target.app}: ${font.dir}/OFL.txt가 없습니다`);
      if (!css.includes(`font-family:"${font.family} Fallback"`)) problems.push(`${target.app}: ${font.family} 대체 글꼴이 없습니다`);
      if (font.preload && !(existsSync(dir) && readdirSync(dir).some((name) => name.endsWith(`-${font.preload}.woff2`)))) {
        problems.push(`${target.app}: ${font.family}의 미리 받는 조각(${font.preload})이 없습니다`);
      }
    }
  }
  return problems;
}

if (process.argv.includes("--download")) await download();
const problems = check();
for (const problem of problems) console.error(problem);
if (problems.length) process.exit(1);
