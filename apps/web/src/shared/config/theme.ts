// 디자인 토큰(색, 글꼴, 모서리, 화면 너비 구간 등)을 정의합니다. 색을 화면 코드에 직접 적지 않고 이 토큰만 쓰면 기준을 한곳에서 지킬 수 있습니다.

/**
 * 디자인 토큰. 어두운 전시실을 바탕으로, 붉은 점(강조)과 차가운 푸른 빛을 씁니다.
 * 대비(KWCAG 5.4.3): text·muted는 bg 대비 4.5:1 이상, accentText는 작은 글자에도 쓸 수 있는 붉은색(5.4:1).
 * accent는 큰 글자·도형에만 씁니다(3:1 이상). 초점 표시는 focus(파랑), 밝은 바탕(paper) 위에서는 focusOnLight(진한 파랑)입니다.
 */
export const theme = {
  color: {
    bg: "#050505",
    surface: "#0e0e10",
    surface2: "#16161a",
    line: "rgba(244, 242, 238, 0.14)",
    lineStrong: "rgba(244, 242, 238, 0.32)",
    text: "#f4f2ee",
    muted: "rgba(244, 242, 238, 0.7)",
    accent: "#e2283c",
    accentText: "#ff6070",
    glowRed: "rgba(170, 20, 40, 0.55)",
    glowBlue: "rgba(40, 70, 200, 0.45)",
    paper: "#f3f1ec",
    ink: "#141414",
    inkMuted: "#4a4845",
    focus: "#8ab4ff",
    // 밝은 바탕(paper)용 초점 색. 밝은 파랑(focus)은 paper 위에서 대비가 낮아 진한 파랑으로 바꿉니다(KWCAG 5.4.3·6.1.2, 3:1 이상).
    focusOnLight: "#1a4dd6",
  },
  // 대체 글꼴: 웹 글꼴을 받기 전이나 받지 못해도 전시실 분위기가 남도록 고릅니다.
  // 표시 글꼴은 블랙레터(Old English Text MT, 오피스가 깔린 윈도·맥) 다음 운영체제 명조,
  // 본문은 운영체제 명조(맥 AppleMyungjo, 안드로이드 Noto Serif CJK KR, 윈도 바탕), 번호는 고정폭.
  // `var(--이름)`은 CSS 변수입니다. 글꼴 파일을 연결하는 fonts.css가 이 변수에 실제 글꼴 이름을 넣습니다.
  font: {
    display: "var(--font-display-en), var(--font-display-ko), 'Old English Text MT', AppleMyungjo, 'Noto Serif CJK KR', Batang, serif",
    // 영어판은 --font-body-en(Cormorant Garamond)이 앞에 오고, 한국어판은 이 변수가 없어 나눔명조부터 씁니다.
    // `var(--a, 대신할 값)`은 --a가 없을 때 대신할 값을 쓰는 문법입니다.
    body: "var(--font-body-en, var(--font-body)), var(--font-body), AppleMyungjo, 'Noto Serif CJK KR', Batang, 'Times New Roman', serif",
    mono: "var(--font-mono), ui-monospace, 'SF Mono', Menlo, Consolas, D2Coding, monospace",
  },
  // 모서리 둥글기, 화면 너비 구간(breakpoint), 쌓이는 순서(z-index), 움직임 곡선
  radius: { sm: "8px", md: "14px", lg: "24px", pill: "999px" },
  bp: { sm: "640px", md: "900px", lg: "1200px" },
  z: { nav: 40, cursor: 60, gate: 80 },
  ease: { out: "cubic-bezier(0.22, 1, 0.36, 1)" },
  // `as const`를 붙이면 값이 string이 아니라 "#050505" 그대로의 타입이 되고 고칠 수 없게 됩니다(읽기 전용).
} as const;

// 위 객체에서 타입을 뽑아냅니다. styled.d.ts가 이 타입을 styled-components에 알립니다.
export type Theme = typeof theme;

/** 미디어 쿼리 모음. styled-components의 CSS 안에서 `${media.md} { … }`처럼 씁니다. 숫자를 여기저기 적지 않고 구간 이름으로 씁니다. */
export const media = {
  sm: `@media (min-width: ${theme.bp.sm})`,
  md: `@media (min-width: ${theme.bp.md})`,
  lg: `@media (min-width: ${theme.bp.lg})`,
  // 운영체제에서 "동작 줄이기"를 켠 경우와, 마우스처럼 정밀한 포인터를 쓰는 경우
  reduced: "@media (prefers-reduced-motion: reduce)",
  finePointer: "@media (hover: hover) and (pointer: fine)",
};
