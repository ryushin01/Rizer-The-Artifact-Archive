# 디자인 시스템

두 앱은 스타일 체계가 다릅니다. 섞지 않습니다(`AGENTS.md`). 접근성 점검표는 `docs/accessibility.md`, Storybook은 전시실 빌드에 함께 올라갑니다(https://rizer-ryushin01.vercel.app/storybook/index.html, 관리 화면은 `pnpm --filter @rizer/admin storybook`).

## 전시실(`apps/web`): styled-components + 토큰

토큰은 `apps/web/src/shared/config/theme.ts`의 `theme` 하나이고, 어두운 전시실 바탕에 붉은 점(강조)과 차가운 푸른 빛을 씁니다.

| 종류   | 값                                                                                                                              |
| ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| 색     | `bg`, `surface`, `surface2`, `line`, `lineStrong`, `text`, `muted`, `accent`, `accentText`, `glowRed`, `glowBlue`, `paper`, `ink`, `inkMuted`, `focus` |
| 글꼴   | `font.display`(블랙레터·명조), `font.body`(명조), `font.mono`. 영어판은 Cormorant Garamond가 앞에 옴                              |
| 모양   | `radius`(sm 8·md 14·lg 24·pill), `bp`(sm 640·md 900·lg 1200), `z`(nav·cursor·gate), `ease.out`                                    |
| 매체   | `media.sm`·`md`·`lg`, `media.reduced`(동작 줄이기), `media.finePointer`                                                         |

- 대비(KWCAG 5.4.3): `text`·`muted`는 `bg` 대비 4.5:1 이상, `accentText`는 작은 글자용, `accent`는 큰 글자·도형·초점 표시용(3:1 이상)입니다
- 공용 부품은 `apps/web/src/shared/ui`(`Container`, `MonoLabel`, `Display`, `Button`, `LinkButton`, `IconButton`, `VisuallyHidden`, `SectionHeader`, `SnapshotNotice` 등)이며 스토리(`*.stories.tsx`)가 있습니다
- 전역 스타일(`GlobalStyle`)은 초점 표시(`:focus-visible` 3px), `.sr-only`, 동작 줄이기(`html[data-motion="reduce"]`)를 맡습니다
- 스타일 컴포넌트 파일은 `"use client"`이고 서버 컴포넌트는 데이터를 props로 넘깁니다

## 관리 화면(`apps/admin`): shadcn/ui + Tailwind CSS v4

- 공용 UI는 `packages/ui`(`@rizer/ui`)의 shadcn/ui 컴포넌트(Base UI의 `render` prop)입니다: `button`, `card`, `dialog`, `alert-dialog`, `dropdown-menu`, `field`, `input`, `select`, `sheet`, `sidebar`, `table`, `tabs`, `tooltip`, `skip-link`, `sonner` 등
- 토큰은 CSS 변수(`apps/admin/src/_app/styles/globals.css`의 `:root`와 `packages/ui/src/styles/globals.css`의 `@theme inline`)이고, 데스크톱 모양 테마(흰 바탕, 거의 검은 글자, 검은 기본 버튼, 유리 질감 카드, 파란 선택 표시)입니다. 사용자 지시로 이 개편 화면의 글자 대비는 4.5:1을 맞추지 않습니다(`globals.css` 주석)
- CSS는 Stylelint(`pnpm lint:css`)와 Prettier로 검사합니다. Tailwind 지시어(`@theme`, `@source`, `@custom-variant`, `@apply`)는 `stylelint.config.mjs`에서 허용합니다
- 접근성 린트는 두 앱 모두 `eslint-plugin-jsx-a11y` recommended(`packages/config/eslint-next.mjs`)입니다
