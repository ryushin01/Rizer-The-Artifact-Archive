# 디자인 시스템

두 앱은 스타일 체계가 다릅니다. 섞지 않습니다(`AGENTS.md`). 접근성 점검표는 `docs/accessibility.md`, Storybook은 전시실 빌드에 함께 올라갑니다(https://rizer-web-ryushin01.pages.dev/storybook/, 관리 화면은 `pnpm --filter @rizer/admin storybook`).

## 전시실(`apps/web`): styled-components + 토큰

토큰은 `apps/web/src/shared/config/theme.ts`의 `theme` 하나이고, 어두운 전시실 바탕에 붉은 점(강조)과 차가운 푸른 빛을 씁니다.

| 종류   | 값                                                                                                                              |
| ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| 색     | `bg`, `surface`, `surface2`, `line`, `lineStrong`, `text`, `muted`, `accent`, `accentText`, `glowRed`, `glowBlue`, `paper`, `ink`, `inkMuted`, `focus`, `focusOnLight` |
| 글꼴   | `font.display`(블랙레터·명조), `font.body`(명조), `font.mono`. 영어판은 Cormorant Garamond가 앞에 옴                              |
| 모양   | `radius`(sm 8·md 14·lg 24·pill), `bp`(sm 640·md 900·lg 1200), `z`(nav·cursor·gate), `ease.out`                                    |
| 매체   | `media.sm`·`md`·`lg`, `media.reduced`(동작 줄이기), `media.finePointer`                                                         |

- 대비(KWCAG 5.4.3): `text`·`muted`는 `bg` 대비 4.5:1 이상, `accentText`는 작은 글자용, `accent`는 큰 글자·도형용(3:1 이상)입니다
- 초점 표시는 `focus`(차가운 파랑 `#8ab4ff`, 1.6.3에서 노랑을 뺌)의 3px 외곽선입니다. 밝은 바탕(FAQ)에서는 `focusOnLight`(진한 파랑 `#1a4dd6`)로 바꿉니다. 강조색(`accent`, 빨강)은 초점 표시에 쓰지 않습니다(1.7.1에서 주석 링크 복사·연표·전승 지도에 남은 빨강 2px를 바꿈)
- 글꼴: 제목은 UnifrakturCook(영문 블랙레터)·Song Myung(한글), 본문은 Nanum Myeongjo(영어판은 Cormorant Garamond가 앞), 번호·라벨은 Nanum Gothic Coding. 파일은 저장소에 두고 함께 냅니다(`apps/web/src/_app/fonts`)
- 움직임: 화면 전환(React `<ViewTransition>`: 화면 흐려지기, 카드 사진이 딥줌 뷰어로 커지기), 히어로 사진 전환, 스크롤 문장, 커서 점, 안내 투어. 모두 메뉴의 움직임 버튼이나 운영체제의 "동작 줄이기"로 멈춥니다(`html[data-motion="reduce"]`, `selectReducedMotion`)
- 공용 부품은 `apps/web/src/shared/ui`(`Container`, `MonoLabel`, `Display`, `Button`, `LinkButton`, `IconButton`, `VisuallyHidden`, `SectionHeader`, `SnapshotNotice` 등)이며 스토리(`*.stories.tsx`)가 있습니다
- 전역 스타일(`GlobalStyle`)은 초점 표시(`:focus-visible` 3px), `.sr-only`, 동작 줄이기(`html[data-motion="reduce"]`)를 맡습니다
- 스타일 컴포넌트 파일은 `"use client"`이고 서버 컴포넌트는 데이터를 props로 넘깁니다

## 관리 화면(`apps/admin`): shadcn/ui + Tailwind CSS v4

- 공용 UI는 `packages/ui`(`@rizer/ui`)의 shadcn/ui 컴포넌트(Base UI의 `render` prop)입니다: `alert`, `alert-dialog`, `badge`, `button`, `card`, `checkbox`, `dropdown-menu`, `empty`, `field`, `input`, `label`, `pagination`, `select`, `separator`, `skeleton`, `skip-link`, `sonner`, `table`, `textarea`. 쓰는 것만 둡니다(1.6.6에서 쓰지 않던 `sidebar`·`sheet`·`dialog`·`tabs`·`tooltip` 등 10개를 지움). 필요해지면 `shadcn` CLI로 다시 더합니다
- 앱 틀은 데스크톱 운영체제 모양입니다: 위쪽 메뉴 막대(`MenuBar`), 아래쪽 Dock(`Dock`, 이름표는 늘 DOM에 있고 Escape로 숨김), 유리 질감 위젯(`.glass`), 가운데 정렬한 화면 제목(`PageHeading`)
- 글꼴: 영문·숫자 Sofia Sans, 한글 Nanum Myeongjo(1.6.5), 고정폭 Geist Mono(`apps/admin/src/_app/fonts`)
- 토큰은 CSS 변수(`apps/admin/src/_app/styles/globals.css`의 `:root`와 `packages/ui/src/styles/globals.css`의 `@theme inline`)이고, 데스크톱 모양 테마(흰 바탕, 거의 검은 글자, 검은 기본 버튼, 유리 질감 카드, 파란 선택 표시)입니다. 사용자 지시로 이 개편 화면의 글자 대비는 4.5:1을 맞추지 않습니다(`globals.css` 주석)
- CSS는 Stylelint(`pnpm lint:css`)와 Prettier로 검사합니다. Tailwind 지시어(`@theme`, `@source`, `@custom-variant`, `@apply`)는 `stylelint.config.mjs`에서 허용합니다
- 접근성 린트는 두 앱 모두 `eslint-plugin-jsx-a11y` recommended(`packages/config/eslint-next.mjs`)입니다
