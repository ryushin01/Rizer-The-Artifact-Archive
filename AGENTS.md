# Rizer — The Artifact Archive

`next dev`가 넣던 영어 안내 블록은 각 앱의 `next.config.ts`의 `agentRules: false`로 꺼 두었으므로 이 파일은 손으로 관리합니다. 그 블록의 내용은 이렇습니다: 이 저장소의 Next.js 16은 학습 데이터와 API·규칙·파일 구조가 다를 수 있으니, 코드를 쓰기 전에 앱 폴더의 `node_modules/next/dist/docs/`에서 해당 안내를 읽고 지원 중단(deprecation) 안내를 따릅니다.

## 1. 프로젝트 개요

전설 속 유물을 딥줌으로 확대해 보고 부분마다 달린 해설을 읽는 온라인 전시실(`apps/web`)과, 큐레이터가 유물·해설·주석을 편집하는 관리 화면(`apps/admin`)입니다. 한국어 UI(영어판 `/en`).

- 화면 축: 전시실(공개 웹) · 큐레이터 어드민
- RSS: 전시실 `/feed.xml`(RSS 2.0, 한국어, 유물 소식 30건 + 변경 기록, 최대 50건). `<head>`에 자동 발견 링크(`alternates.types`). 변경 기록은 서버리스에 `CHANGELOG.md`가 없어 `apps/web/src/shared/feed/changelog-entries.json` 사본을 쓰므로, **CHANGELOG.md를 고치는 PR(버전 올림)은 `pnpm --filter @rizer/web changelog`를 돌려 사본도 함께 커밋**합니다(안 하면 단위 테스트가 실패).
- 운영(Cloudflare Pages 정적 데모): 전시실 https://rizer-web-ryushin01.pages.dev · 관리 화면 https://rizer-admin-ryushin01.pages.dev/login (**게스트로 둘러보기**, 브라우저 안 세션·읽기 전용) · Storybook https://rizer-web-ryushin01.pages.dev/storybook/ · 시드 타일 https://rizer-tiles-ryushin01.pages.dev
- 먼저 `README.md`, `docs/DEVELOPMENT.md`(명령·환경 변수·알려진 함정), `docs/ARCHITECTURE.md`(데이터 흐름·FSD·상태 관리·접근성)를 읽습니다. 그 밖에 `docs/sequence-diagrams.md`(흐름 7개), `docs/DEPLOYMENT.md`, `docs/API.md`, `docs/INTEGRATION.md`, `docs/DESIGN_SYSTEM.md`, `docs/RUNBOOK.md`, `docs/accessibility.md`, `docs/credits.md`, `docs/adr/`, `ROADMAP.md`, `SECURITY.md`가 있습니다.

## 2. 기술 스택과 구조

- pnpm + Turborepo 모노레포. `apps/web`(Next.js 16.5, styled-components, Redux Toolkit + redux-saga, OpenSeadragon, React `<ViewTransition>`), `apps/admin`(Next.js 16.5, shadcn/ui, Drizzle ORM, PGlite·Neon, NextAuth, Annotorious), `packages/{config,domain,storage,tiles,ui}`
- Next.js 16.5는 학습 데이터와 다릅니다. 코드를 쓰기 전에 `apps/<앱>/node_modules/next/dist/docs/`의 해당 문서를 읽습니다(Cache Components, `revalidateTag(tag, profile)`, 오류 화면의 `retry` 등).
- FSD: 층 순서 `_app` → `_pages` → `widgets` → `features` → `entities` → `shared`(Next.js라 계층 이름이 `_app`, `_pages`). `src/app`의 라우트 파일은 다시 내보내기만 합니다. 한 페이지에서만 쓰는 코드는 그 페이지 슬라이스에 두고, 두 곳 이상에서 쓰면 `features`·`widgets`로 올립니다. 관리 화면의 서버 코드는 FSD 밖 `src/server`, `src/db`에 둡니다.
- 경계는 `pnpm lint`가 강제합니다: ESLint(`packages/config/eslint-fsd.mjs`)는 계층 간 import, Steiger(각 앱의 `steiger.config.mjs`)는 공개 API·세그먼트 이름·한 곳에서만 쓰는 슬라이스를 봅니다.
- 공개 사이트는 styled-components + Redux Toolkit + redux-saga만, 관리 화면은 shadcn/ui(`packages/ui`, Base UI의 `render` prop)만 씁니다. 두 스타일 체계를 섞지 않습니다.
- 공개 사이트의 styled 컴포넌트 파일은 `"use client"`입니다. 서버 컴포넌트는 데이터를 읽어 props로 넘깁니다.

## 3. 설치·개발 명령

- 패키지 매니저: pnpm만 씁니다(`packageManager`에 고정), Node.js 24(`.node-version`). 명령은 저장소 루트에서 실행하고, 앱 하나는 `pnpm --filter <이름>`으로 실행합니다.

```bash
pnpm install
pnpm dev                                  # 관리 화면(3000) + 공개 사이트(3001), .env 없이 PGlite로 돎
pnpm dev:admin                            # 관리 화면만
pnpm storybook                            # 공개 사이트 Storybook(6006)
pnpm --filter @rizer/admin storybook      # 관리 화면 Storybook(6007)
pnpm --filter @rizer/admin db:reset       # 개발 DB(PGlite) 지우고 다시 시드
pnpm seed:images                          # 시드 원본 받아 타일로 자르기(--synthetic, --only, --missing)
pnpm --filter @rizer/admin export:seed-tiles   # 공개용 정적 타일과 seed-images.json 다시 만들기
pnpm tiles <원본> <출력 폴더> [이름]
pnpm --filter @rizer/web snapshot         # 공개 사이트용 사본 다시 만들기(시드로 띄운 관리 화면 필요)
pnpm --filter @rizer/web changelog        # CHANGELOG.md를 고쳤다면 RSS 피드용 사본(changelog-entries.json) 다시 만들기
```

- 오프라인 대체: 공개 사이트가 관리 화면 공개 API(`ARCHIVE_API_URL`)에 8초 안에 닿지 못하면 `apps/web/src/shared/api/snapshot/archive-snapshot.json`(서버에서만 읽음)으로 목록·상세·검색(`/api/search`, `x-archive-snapshot: 1`)을 답하고 `role="status"` 안내를 띄웁니다. 유물·해설 시드를 바꾸면 사본도 다시 만듭니다. 자세히: `docs/DEVELOPMENT.md`.

- 개발 값은 각 앱의 `.env.development`, 운영 변수 목록은 `.env.example`에 있습니다. 이름만: admin `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `SEED_DEMO`, `CURATOR_PASSWORD`, `STORAGE_DRIVER`, `S3_*`, `BLOB_READ_WRITE_TOKEN`, `STORAGE_PUBLIC_URL`, `STATIC_TILES_URL`, `WEB_URL`, `WEB_REVALIDATE_URL`, `REVALIDATE_SECRET` / web `ARCHIVE_API_URL`, `NEXT_PUBLIC_ARCHIVE_API_URL`, `REVALIDATE_SECRET`, `SITE_URL`, `STORAGE_PUBLIC_URL`
- 빌드 때 읽는 변수(`next.config.ts`의 CSP 등)는 `turbo.json`의 `build.env`에 적어야 Turborepo 빌드(서버 모드의 Vercel 빌드 포함)에 넘어갑니다.
- 정적 데모(`NEXT_PUBLIC_DEMO=1`, `pnpm --filter <앱> build:static`): 서버 전용 모듈은 같은 이름의 `*.demo.ts(x)`가 먼저 골라지고(`turbopack.resolveExtensions`), 서버 전용 라우트는 `route.server.ts`(서버 모드에서만 라우트)입니다. 서버 코드를 고치면 `.demo` 짝의 모양(내보내는 이름·타입)도 맞춥니다. `.demo` 파일에서 같은 이름의 원본을 다시 내보내면 자기 자신을 고르므로 값은 직접 둡니다.

## 4. 검사·테스트 명령

완료 기준: 루트에서 `pnpm check`가 통과(CI와 같은 검사, `scripts/check.mts`). 단계만 돌리려면 `pnpm check static unit`처럼 이름을 줍니다.

| 단계 | 내용 |
|---|---|
| `static` | `pnpm audit --prod --audit-level high`, 서식(Prettier), 스타일 린트(Stylelint), 타입 검사(`next typegen` + tsc7), 린트(ESLint + Steiger) |
| `unit` | Vitest 단위 + 커버리지(로직 계층 `shared/lib`·`*/model`·`*/api`·사가 80%, 전체는 기준을 정한 때의 값 아래로 못 내려감. 각 `vitest.config`의 `thresholds`) |
| `storybook` | 두 앱의 모든 스토리 + axe(위반이면 실패) |
| `seed` · `offline` · `build` | 합성 딥줌 이미지(`seed:images --synthetic --missing`), 바깥 연결을 막은 채 두 앱 빌드(`scripts/offline-build.mts`, 인터넷 없이 빌드되는지), 두 앱 빌드(E2E 값) |
| `e2e` | Playwright(관리 3180, 공개 3181, 관리 화면 끈 공개 3182, 운영 DB가 끊긴 관리 3183, 메모리 DB). `E2E_SHARD=1/2`로 나눔 |
| `perf` | size-limit(JS 480 kB, CSS 96 kB gzip), Web Vitals(`e2e/vitals.spec.ts`, LCP 2.5초·CLS 0.1), Lighthouse CI(`lighthouserc.json`, 보고서는 파일로만) |
| `visual` | 시각 회귀(`e2e/visual.spec.ts`, Linux에서만. 기준은 CI의 `update-visual` 수동 실행 결과물) |

- 커밋 전: husky가 `lint-staged`(`lint-staged.config.mjs`)로 바뀐 파일에 ESLint(앱별)·Stylelint·Prettier를 돌립니다(`prepare`가 설치, `--no-verify` 금지).
- CI(`.github/workflows/ci.yml`, `main` 푸시·모든 PR)는 작업마다 이 단계를 부릅니다. 필수 검사 이름은 마지막 작업 `check`입니다. 번들 예산·Lighthouse 기준 숫자는 사용자 승인 없이 바꾸지 않습니다.
- 관리 화면 공개 API 부하는 로컬에서만 잽니다: `pnpm --filter @rizer/admin load`(localhost가 아니면 거절).
- `apps/web/e2e/offline.spec.ts`는 외부 요청을 모두 막은 상태, 관리 화면이 꺼진 상태(3182, 사본), 운영 DB가 끊긴 관리 화면(3183, 읽기 전용 데모 모드), 이미지 저장소(`/tiles`·`/files`)가 끊긴 상태에서 전시실 모든 화면(한국어·영어)·Storybook·관리 화면 게스트 화면이 내용과 함께, 외부 요청·깨진 사진·axe 위반 없이 뜨는지 봅니다. 새 화면·상태를 만들면 이 목록(`WEB_SCREENS`)에도 넣습니다.
- E2E·Lighthouse 환경 값은 `apps/web/e2e/env.ts` 한 곳에 있고 `pnpm check`가 넣습니다.
- 스토리(`*.stories.tsx`)와 테스트를 컴포넌트 옆에 둡니다. 관리 화면의 서버 액션은 스토리에서 `sb.mock()`과 같은 폴더의 `__mocks__`로 바꿉니다.
- **Testing Library 원칙:** 구현 세부가 아니라 사용자가 보는 동작을 검사하고, 요소는 역할·이름(`getByRole`)으로 찾습니다. 버그를 고치면 고치기 전에 실패하는 테스트를 함께 넣습니다. 도구는 단위·컴포넌트 Vitest + `@testing-library/react`(+ `user-event`, `jest-dom`), 사가는 `redux-saga-test-plan`, 화면 흐름 Playwright E2E, 접근성 axe(Storybook 스토리 테스트 `addon-a11y`, E2E의 `@axe-core/playwright`)입니다.

## 5. 코드 스타일

- TypeScript strict(`packages/config/tsconfig.base.json`을 모든 앱·패키지가 이어받음), `any`·`as` 단언·`@ts-ignore` 금지. 타입 검사는 `tsc7`(`packages/config`의 TypeScript 7), 도구용 TypeScript는 6입니다.
- **서식:** Prettier(`.prettierrc.json`, `printWidth: 140`, 큰따옴표·세미콜론은 기본값)를 따르고 `pnpm format`이 고칩니다. 마크다운·생성 파일·시드 자료는 `.prettierignore`로 뺍니다. Biome은 쓰지 않습니다. CSS는 Stylelint(`stylelint.config.mjs`)를 따릅니다.
- 위 FSD·스타일 체계 규칙을 지킵니다. `apps/admin`은 CommonJS 패키지라 tsx 스크립트는 `.mts`로 씁니다.
- 유물 데이터의 원본은 `packages/domain/src/seed`(카탈로그·주석)입니다. 바꾸면 `docs/credits.md`와 영어 번역(`seed/en`)도 맞춥니다. 사진은 CC0 소장품만 쓰고 출처(`source`)를 밝힙니다.
- **주석:** 실행 소스(두 앱의 `src`, `packages/{domain,storage,tiles}`)에는 설명 주석이 있습니다(파일 맨 위 무엇·왜, 함수 위 `/** */`, 줄 위 문법과 까닭). 새로 쓰는 줄 위 주석은 의미 있는 줄에만 달고(뻔한 줄 생략), 데이터·생성 파일은 맨 위 설명만 둡니다. 기존 주석은 그대로 두고, 코드를 고치면 그 줄의 주석도 함께 고칩니다. JSX 자식 자리는 `{/* */}`, `eslint-disable-next-line`과 대상 줄 사이에는 주석을 끼우지 않습니다. 자세히: `docs/DEVELOPMENT.md`의 `코드 주석`.
- **React:** effect가 값을 읽기만 하면 `useEffectEvent`(의존성 검사를 끄지 않음), 의존성에는 객체 대신 값, 요소에 리스너를 달 때는 ref 콜백의 정리 함수, 브라우저 값은 `useClientValue`, 스크롤 연출은 `useScrollFrame`(전시실 `shared/lib/hooks`). 서버 컴포넌트가 클라이언트 컴포넌트에 넘기는 값은 쓰는 만큼만 줄입니다(`_pages/home/model.ts`).
- 데이터를 읽는 서버 컴포넌트는 Suspense 안에 둡니다(CI 빌드 프리렌더 오류). 그 밖의 함정은 `docs/DEVELOPMENT.md`의 `알려진 함정` 표를 먼저 봅니다.
- 접근성(WCAG 2.2·KWCAG 2.2, 기본은 공통 규칙): 새 UI는 KWCAG 2.2 항목을 직접 점검하고(`docs/accessibility.md`), 보이는 글자를 접근 이름에 낱말로 넣습니다(6.5.3). 자동 검사는 eslint-plugin-jsx-a11y recommended(`packages/config/eslint-next.mjs`), Storybook·Playwright의 axe, Lighthouse 접근성 100점 하한입니다.

## 6. Git·PR

- **흐름: GitHub Flow.** `main`에 직접 커밋·푸시하지 않고, 최신 `main`에서 브랜치를 만들어 PR로만 병합합니다.
- **브랜치 이름:** `feat/…`, `fix/…`, `refactor/…`, `docs/…`, `test/…`, `chore/…`, `release/…`(실제로는 `perf/…`도 씀, 예: `feat/artifacts-300`, `perf/artifact-viewer-tbt`).
- **커밋 메시지: Conventional Commits가 표준**입니다(`<타입>: <한국어 요약> (x.y.z)`, 타입 `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `style`, `chore`, `ci`, `build`). 이 저장소의 실제 관례는 다릅니다: 기능 PR은 타입 없이 버전을 괄호 없이 붙였고(`유물 300점으로 늘리기 1.2.0: 새 유물 100점, …`), 타입을 쓴 PR도 버전을 괄호 없이 끝에 붙였습니다(`fix: 딥줌 뷰어를 캔버스로 그려 CI Lighthouse 점수가 러너에 따라 떨어지던 문제 1.0.1`). 새 PR은 표준 형식(`feat: … (1.3.0)`)으로 씁니다. 문서·잡일은 버전 없이 `docs: …`, `chore: …`. 호환이 깨지면 본문에 `BREAKING CHANGE:`.
- 본문은 한국어 목록으로 적습니다.
- **작성자:** 커밋 작성자는 항상 ryushin01(`ryushin0 <141554987+ryushin01@users.noreply.github.com>`)입니다(기여자는 ryushin01만 남김). 백엔드 코드가 있는 저장소라 공동 작성자 줄은 `Co-Authored-By: <실제로 작업한 모델> <noreply@anthropic.com>`(모델 이름은 고정하지 않고 그 커밋을 만든 모델로 적음, 예: `Claude Fable 5.2`) 하나만 넣습니다.
- GitHub Actions가 커밋하는 워크플로는 작성자를 ryushin01로 설정합니다(`github-actions[bot]` 금지). Dependabot PR은 그대로 병합하지 말고 같은 변경을 ryushin01 커밋으로 다시 만들어 병합합니다.
- **버전: Semantic Versioning.** 루트와 두 앱(`apps/web`, `apps/admin`)의 `package.json` `version`, README 버전 배지를 함께 맞춥니다. `packages/*`는 `0.1.0` 그대로 둡니다.
- **변경 기록: Keep a Changelog 기반.** `CHANGELOG.md`(제목 `# 변경 기록`)에 최신 버전을 위에 두고 `## x.y.z — YYYY-MM-DD` 아래 요약 문단과 주제별 `###` 소제목(예: `### 새 유물`, `### 운영`)으로 적습니다. `[Unreleased]` 절과 추가·변경·수정·제거 소제목은 쓰지 않습니다(표준과 다른 점).
- **병합:** squash(제목 끝에 `(#번호)`). CI가 통과하면 바로 병합하고 CodeRabbit 리뷰는 기다리지 않습니다.

## 7. 배포·릴리스

- 2026-12-06부터 Cloudflare Pages 정적 데모 셋: `rizer-web-ryushin01`(전시실), `rizer-admin-ryushin01`(관리 화면), `rizer-tiles-ryushin01`(시드 타일 1만 9천 개, 사이트당 파일 2만 개 한도 때문에 분리). Workers 무료(요청당 CPU 10ms)로는 서버 PGlite·서버 렌더링이 안 되어 정적으로 냅니다. `main`에 병합되면 `.github/workflows/deploy.yml`이 `pnpm --filter @rizer/web deploy:static`, `pnpm --filter @rizer/admin deploy:static`으로 올립니다(저장소 시크릿 `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`, 없으면 경고를 남기고 건너뜀. 손으로 실행해도 `main`에서만 배포하고, 올린 뒤 운영 주소 두 곳을 확인). 타일이 바뀌면 이 Mac에서 `pnpm --filter @rizer/web deploy:tiles`로 따로 올립니다.
- 서버 모드(Vercel `rizer-web`·`rizer-admin`, Neon `rizer-db`, Vercel Blob `rizer-archive`)는 코드·환경 변수를 그대로 두었습니다. 되돌리는 방법(마지막 Vercel 판 `v1.5.8`)과 순서는 `docs/DEPLOYMENT.md`.
- 공개 데모: 관리 화면의 게스트 계정(`guest@rizer.dev`)은 저장·삭제·업로드가 거절되는 읽기 전용입니다. 운영 DB(Neon)에 3초 안에 닿지 못하면 관리 화면은 시드 데이터(전시실 사본과 같음)를 읽기 전용 데모 모드로 보여 줍니다(`src/db/server.ts`의 `getConsoleDb`, 공개 API는 쓰지 않음).
- 릴리스: 병합 뒤 `v1.2.0` 태그, 제목 `v1.2.0 — <요약>` 형식의 GitHub 릴리스(대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG 해당 절)를 만들고 `bash ~/Documents/Archive/Backup/backup.sh`로 백업합니다.
- 진행 기록: Obsidian 보관함 `01_Projects/Rizer-The-Artifact-Archive/Rizer-The-Artifact-Archive v1.0.0 고도화 계획.md`. 소개가 크게 바뀌면 프로필 저장소 `ryushin01/ryushin01` README 표를 고칩니다.

## 8. 보안·주의사항

- 비밀값과 운영 `.env`는 커밋하지 않습니다. 공개 데모에 운영 DB 접속 정보나 유료 키를 넣지 않습니다.
- DB 스키마(`apps/admin/src/db/schema.ts`)를 바꾸면 `pnpm --filter @rizer/admin db:generate`로 마이그레이션을 만들어 커밋합니다. 마이그레이션은 관리 화면이 DB를 열 때 자동 적용되므로(`src/db/index.ts`), 운영 Neon에도 배포 뒤 바로 적용됩니다. 되돌리기 어려운 변경은 조심합니다.
- 시드 타일은 Vercel Blob에 두지 않습니다(Hobby 고급 작업 월 2,000회 한도). 유물을 더 늘리기 전에 R2(`STORAGE_DRIVER=s3`, `STATIC_TILES_URL`)로 옮기기를 권합니다. Git LFS는 쓰지 않습니다.
- 공개 사이트 주소를 바꿀 때는 `docs/DEPLOYMENT.md`의 순서를 지킵니다(환경 변수만 먼저 바꾸지 않기).
- 관리 화면 CSP의 `allowEval`(Annotorious의 PixiJS)과 `apps/web/public/favicon.png`(Storybook 로고 대신 아이콘으로 잡히도록)는 이유가 있어 둔 것입니다.

- CI·배포·릴리스 상태는 명령 결과(`gh run`, `gh release`, `curl`, Cloudflare·Vercel API)로 확인한 것만 말합니다.
- 먼저 묻기: 새 런타임 의존성, 빌드·배포 설정(`next.config.ts`, `turbo.json`, `scripts/build-static.mts`, `tsconfig`) 변경, 운영 Neon에 적용될 되돌리기 어려운 마이그레이션.
- 절대 금지: 비밀값을 `NEXT_PUBLIC_*`에 넣기, 운영 `.env` 커밋, `eslint-disable`·`--no-verify`로 검사 우회, `main` 직접 푸시.

## 9. 공통 규칙

규칙은 3계층입니다. 1층 전역(`~/.claude/CLAUDE.md`, OpenCode는 `~/.config/opencode/AGENTS.md`로 같은 파일) → 2층 ryushin01 공통(`~/Documents/GitHub/CLAUDE.md`, Claude Code만 읽음) → 3층 이 파일. 충돌하면 이 파일이 우선합니다. 2층을 읽지 못하는 도구를 위해 핵심을 아래에 요약합니다.

- 답변·커밋·PR·문서·주석은 한국어로 씁니다.
- 허락을 묻지 않고 끝까지 진행한 뒤 한 번에 보고합니다. 비용이 드는 일, 비밀값 새로 만들기, 디자인 결정, 되돌리기 어려운 일, 다른 조직 저장소에 공개로 글 올리기는 진행 전에 보고하고 결정을 받습니다.
- 사용자의 진행 중 작업을 보호합니다. 커밋하지 않은 변경이 있으면 `git worktree add`로 따로 작업하고 끝나면 지웁니다.
- 기여자는 ryushin01만 남깁니다(커밋 작성자·`Co-Authored-By`·Actions·Dependabot 규칙은 6절).
- 배포는 지금 Cloudflare Pages(정적 데모)입니다. 사용자가 배포일을 정하면 그 전에는 PR만 올려 둡니다(병합하면 배포됨).
- 공개 데모에 실제 DB 접속 정보·유료 API 키·로컬 `.env` 값을 넣지 않고, 데모 모드가 꺼지면 원래 동작이 그대로여야 합니다.
- 병합 뒤 릴리스·백업·보관함 기록·프로필 README 갱신은 7절을 따릅니다. 문서만 바뀐 병합은 버전·릴리스를 생략합니다(2026-12-13 사용자 결정).
- 다른 세션 공지는 ryushin01 그룹 세션에만 보냅니다(Etc 그룹·다른 계정 세션 제외).

## 10. 결정·WBS

- 질문·답·결정 전문은 [`docs/DECISIONS.md`](docs/DECISIONS.md)에 남기고, 핵심 결정만 아래에 한 줄로 더합니다.
- 작업 분해는 파트별 [`docs/wbs/`](docs/wbs/README.md)에 씁니다.

### 결정

- 아직 없음
