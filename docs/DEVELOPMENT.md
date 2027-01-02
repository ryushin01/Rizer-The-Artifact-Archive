# 개발 가이드

## 준비

- Node.js 24(`.node-version`), pnpm 12(`packageManager`에 고정). 저장소 루트에서 명령을 실행합니다.
- 시드 유물의 타일은 저장소(`apps/web/public/tiles`)에 들어 있어, 받은 그대로 실행해도 이미지가 보입니다. 원본부터 다시 만들려면 `pnpm seed:images`로 원본을 받아 `apps/admin/.data/storage`에 자르고(git에 넣지 않음), 공개용으로 바꿀 때는 `pnpm --filter @rizer/admin export:seed-tiles`로 정적 타일과 `src/db/seed-images.json`을 다시 만듭니다. 이유는 [배포](DEPLOYMENT.md)를 보세요.
  - 원본은 The Met·클리블랜드 미술관 Open Access에서 받아 `apps/admin/.data/originals`에 보관합니다. 다시 실행하면 받은 원본을 재사용합니다.
  - 네트워크 없이 확인하려면 `pnpm --filter @rizer/admin seed:images --synthetic`(무늬 이미지, CI·E2E용).
  - 한 점만: `pnpm --filter @rizer/admin seed:images --only excalibur,gram`
  - 새로 추가한 시드 유물만: `pnpm --filter @rizer/admin seed:images --missing` (기본 타일 510px, 긴 변 최대 3000px)
  - 시드 유물을 추가하면 이미 데이터가 있는 DB에도 서버가 시작할 때 없는 슬러그만 골라 넣습니다(주석 포함). 관리 화면에서 지운 시드 유물은 `deleted_seed_slugs`에 남아 다시 넣지 않습니다(되살리려면 그 줄을 지웁니다).
  - 타일과 함께 미리보기(긴 변 1600px, 첫 화면·공유 이미지)와 썸네일(긴 변 960px, 유물 카드·관리 목록)을 만듭니다. 0.7.0 전에 올린 이미지처럼 썸네일이 없으면 카드는 미리보기를 씁니다.
  - 카탈로그의 해설·출처·사진·주석을 고치면, 시드로 넣은 뒤 아무도 고치지 않은 유물(수정 시각 = 생성 시각)은 서버가 시작할 때 맞춰집니다. 큐레이터가 고친 유물은 건드리지 않습니다.
- 개발 DB는 PGlite(`apps/admin/.data/pglite`)입니다. 비어 있으면 시드(계정 2개, 유물 전부, 주석)를 넣고, 이미지가 빈 유물에는 `seed/manifest.json`의 이미지를 붙입니다. 처음부터 다시: `pnpm --filter @rizer/admin db:reset`.

## 명령

| 명령 | 설명 |
|---|---|
| `pnpm check` | CI와 같은 검사를 모두(`scripts/check.mts`). `pnpm check static unit`처럼 단계만 고를 수 있음 |
| `pnpm dev` | 관리 화면(3000)과 공개 사이트(3001) |
| `pnpm dev:admin` | 관리 화면만 |
| `pnpm typecheck` | TypeScript 7(`tsc7`)로 타입 검사. 도구용 TypeScript는 6입니다(typescript-eslint 호환) |
| `pnpm lint` | ESLint(FSD 경계 규칙 `packages/config/eslint-fsd.mjs`)와 Steiger(FSD 구조 검사) |
| `pnpm test` / `test:coverage` | 단위 테스트(Vitest) |
| `pnpm test:storybook` | 두 앱의 모든 스토리를 Chromium에서 그리고 axe 접근성 검사 |
| `pnpm storybook` | 공개 사이트 Storybook 개발 서버(6006). 관리 화면은 `pnpm --filter @rizer/admin storybook`(6007) |
| `pnpm e2e` | 두 앱을 프로덕션 빌드로 띄워 E2E(관리 3180, 공개 3181, 관리 화면을 끈 공개 3182, 운영 DB가 끊긴 관리 3183, 메모리 DB) |
| `pnpm build` | 프로덕션 빌드(서버 모드) |
| `pnpm --filter @rizer/web build:static` / `pnpm --filter @rizer/admin build:static` | 정적 데모 빌드(`NEXT_PUBLIC_DEMO=1`, 각 앱 `out/`). 배포는 `deploy:static`·`deploy:tiles`([배포](DEPLOYMENT.md)) |
| `pnpm tiles <원본> <출력 폴더> [이름]` | 큰 원본을 로컬에서 타일로 자른다 |
| `pnpm --filter @rizer/admin db:generate` | `src/db/schema.ts`를 바꾼 뒤 마이그레이션 SQL 생성(커밋한다) |

작업을 마치면 루트에서 `pnpm check`를 통과시킵니다. CI(`.github/workflows/ci.yml`)도 작업마다 같은 스크립트의 단계를 부릅니다(아래 [CI](#ci)).

## 계정

| 계정 | 비밀번호 | 권한 |
|---|---|---|
| `guest@rizer.dev` | `guest1234` (로그인 화면의 **게스트로 둘러보기**) | 모든 화면 보기. 저장·삭제·업로드는 거절 |
| `curator@rizer.dev` | 개발 `rizer1234`, 운영은 `CURATOR_PASSWORD` | 편집 |

로그인을 15분 안에 5번 틀리면 그 이메일은 15분 동안 잠깁니다(실패는 쿼리 하나로 세어 동시 요청으로도 피할 수 없습니다). 게스트 계정은 비밀번호가 공개돼 있어 잠그지 않습니다. 잠그면 누구든 게스트 버튼을 막을 수 있습니다.

## 환경 변수

개발 값은 각 앱의 `.env.development`에 있고, 운영 값의 목록은 `.env.example`에 있습니다.

| 앱 | 변수 | 설명 |
|---|---|---|
| admin | `DATABASE_URL` | 비우면 PGlite |
| admin | `NEXTAUTH_URL`, `NEXTAUTH_SECRET` | 로그인 |
| admin | `SEED_DEMO`, `CURATOR_PASSWORD` | 운영에서 시드를 넣을지, 큐레이터 비밀번호 |
| admin | `STORAGE_DRIVER`(`local`·`s3`·`blob`), `S3_*`·`BLOB_READ_WRITE_TOKEN`, `STORAGE_PUBLIC_URL` | 원본·타일 저장소 |
| admin | `STATIC_TILES_URL` | 시드 타일(`tiles/…`)을 내보내는 곳. 기본 `WEB_URL` |
| admin | `WEB_URL`, `WEB_REVALIDATE_URL`, `REVALIDATE_SECRET` | 공개 사이트 링크(초안 미리보기 포함)와 캐시 비우기 |
| web | `ARCHIVE_API_URL`, `NEXT_PUBLIC_ARCHIVE_API_URL` | 관리 화면의 공개 API(서버가 읽음). 브라우저 검색은 공개 사이트의 `/api/search`를 거치고, `NEXT_PUBLIC_`은 바닥글의 관리 화면 링크에만 씁니다 |
| web | `REVALIDATE_SECRET`, `SITE_URL`, `STORAGE_PUBLIC_URL` | 두 앱이 함께 가진 비밀값(캐시 비우기, 공개 API를 서버끼리 읽을 때의 Bearer, 초안 미리보기 서명), 사이트 주소, 타일 도메인(CSP) |

## 테스트

- **단위(Vitest):** 각 패키지·앱의 `*.test.ts(x)`. 저장소 테스트는 테스트마다 새 메모리 PGlite(`createTestDb`)를 씁니다. 사가는 `redux-saga-test-plan`의 `expectSaga`로 확인합니다.
- **스토리(Storybook + Vitest 브라우저 모드):** 두 앱 컴포넌트 옆의 `*.stories.tsx`. `play` 함수와 axe 검사가 실패하면 테스트가 실패합니다. 공개 사이트에서 스토어가 필요한 스토리는 `parameters.store`로 처음 상태를 넘깁니다. 관리 화면의 서버 액션은 스토리에서 돌 수 없으므로 `.storybook/preview.tsx`의 `sb.mock()`이 같은 폴더의 `__mocks__`로 바꾸고, 스토리는 `mocked(액션).mockResolvedValue(…)`로 결과를 정합니다.
- **커버리지(`@vitest/coverage-v8`):** `pnpm test:coverage`(또는 `pnpm check unit`). 각 앱·패키지의 `vitest.config`에 기준(`thresholds`)이 있어 내려가면 실패합니다.
  - 로직 계층 `src/{shared/lib,**/model,**/api}/**`(공용 도구·상태·사가·API·서버 액션): 줄·문·분기·함수 80% 이상
  - 전체: 기준을 정한 때의 값(내림)이 하한입니다(두 앱과 `storage`·`tiles`는 1.5.3, `domain`은 1.6.6에서 함수 100%로 올림). 테스트를 늘려 올라가면 하한도 올립니다. 화면 컴포넌트는 스토리 테스트·E2E가 맡아 단위 커버리지 전체 값은 낮습니다.
  - 스토리·테스트용 고정 데이터(`model/fixtures.ts`)는 셈에서 뺍니다. CI는 표를 작업 요약(`$GITHUB_STEP_SUMMARY`)에 씁니다(`scripts/coverage-summary.mts`).
- **E2E(Playwright):** `apps/web/e2e`. 관리 화면에서 만들고 공개하면 공개 사이트에 보이는 흐름까지 확인합니다. 데이터를 바꾸는 테스트는 겹치지 않게 고유한 주소(`Date.now()`)나 다른 유물(뒤랑달)을 씁니다.
- **오프라인 E2E:** `apps/web/e2e/offline.spec.ts`가 아래 상태에서(운영 DB가 끊긴 관리 화면은 [오프라인·로컬 실행](#오프라인로컬-실행)의 3183) 화면마다 내용, 외부 요청 0건, 깨진 사진 0장(`expectNoBrokenImages`), axe 위반 0건을 확인합니다.
  - 외부 요청을 모두 막은 상태(3181): 전시실 모든 화면(첫 화면·전승 지도, 목록, 이름·주석 검색, 전시실 거르기, 유물 상세 딥줌, 주석 바로가기, 안내 투어, 검색창 입력, 404, 영어판, RSS), Storybook, 관리 화면 게스트(로그인·대시보드·목록·편집·주석 편집기)
  - 관리 화면(공개 API·DB)이 꺼진 상태(3182, `ARCHIVE_API_URL`을 아무도 듣지 않는 주소로 둔 같은 빌드): 같은 전시실 화면 목록을 사본으로 그리는지, 요청 때 그리는 목록에 상태 안내가 뜨는지, 검색 API가 사본으로 답하는지(`x-archive-snapshot: 1`), 사본에도 없는 유물이 제목·안내·아카이브 링크를 보이는지
  - 이미지 저장소가 끊긴 상태(`/tiles/…`·`/files/…`를 끊음): 딥줌 타일만 끊기면 미리보기로 열고 주석·투어가 되는지, 미리보기까지 끊기면 LQIP로 그려 첫 화면·목록·상세에 깨진 사진이 없는지, 관리 화면 목록 사진과 주석 편집기의 안내

- **시각 회귀(`e2e/visual.spec.ts`):** 주요 화면(첫 화면·아카이브·유물 상세·영어판·404·관리 화면 로그인·대시보드, 데스크톱·모바일)과 공개 사이트 Storybook의 모든 스토리를 `toHaveScreenshot`으로 기준 이미지(`e2e/__screenshots__`)와 비교합니다.
  - 움직임은 멈추거나 가립니다: 사이트 움직임 끄기 + `prefers-reduced-motion`(화면 전환·첫 화면 슬라이드·스크롤 연출), `animations: "disabled"`, 딥줌 타일과 주석 표시는 `e2e/visual.css`로 숨김, 브라우저 시계 고정(관리 화면 시계·요일), 언어·시간대 고정.
  - 글꼴 렌더링이 운영체제마다 달라 Linux에서만 비교합니다(macOS에서는 건너뜀). CI는 Playwright 공식 Docker 이미지(`mcr.microsoft.com/playwright:v1.66.1-noble`) 안에서 돌립니다.
  - 화면을 일부러 바꿨으면 기준을 새로 찍습니다: GitHub Actions에서 CI를 브랜치로 손으로 실행하며 `update-visual`을 켜고, 결과물 `visual-baseline`을 받아 `apps/web/e2e/__screenshots__`에 덮어써 커밋합니다. 실패했을 때 올라가는 `visual-diff`에는 기준·실제·차이 이미지가 있습니다.
- **Web Vitals(`e2e/vitals.spec.ts`):** 첫 화면·아카이브·유물 상세·영어판 첫 화면의 LCP(2.5초 이하)와 CLS(0.1 이하)를 프로덕션 빌드에서 잽니다(Lighthouse CI와 같은 기준). 긴 작업 시간은 기록만 합니다. CPU를 나눠 쓰면 흔들려 워커 하나로 돌립니다(`pnpm --filter @rizer/web e2e:vitals`).
- **관리 화면 API 부하(로컬 전용):** E2E 값으로 관리 화면을 띄운 뒤 `pnpm --filter @rizer/admin load [-- --concurrency 20 --seconds 20]`. 공개 API의 목록·검색·상세를 섞어 부르고 초당 요청 수와 p50·p95·p99를 찍습니다. localhost가 아닌 주소는 거절합니다(운영 DB 부하 금지). 서버끼리 쓰는 Bearer 비밀값으로 IP별 요청 제한을 받지 않고 서버·DB 자체를 잽니다.

## CI

`.github/workflows/ci.yml`은 `pnpm check`의 단계를 작업으로 나눠 함께 돌립니다. 필수 검사(`main` 보호 규칙)는 마지막 `check` 작업이 모든 작업의 결과를 모아 냅니다.

| 작업 | 단계 | 비고 |
|---|---|---|
| `changes` | - | PR이 `docs/`·Markdown(변경 기록 제외)만 바꿨으면 나머지를 건너뜀 |
| `static` · `unit` · `storybook` | `static` · `unit` · `storybook` | PR은 Turborepo `--affected`로 바뀐 패키지만 |
| `offline` | `offline` | 바깥 연결을 막은 채 두 앱을 다시 빌드(인터넷 없이 빌드되는지) |
| `seed` | `seed` | 합성 시드 이미지를 캐시(시드 목록·타일 코드 해시). 그대로면 만들지 않음(만들면 약 7분) |
| `build` | `build` | 결과를 Turborepo 캐시로 남김. Next 컴파일 캐시(`.next/cache`)도 캐시 |
| `e2e` ×2 | `build e2e` | 같은 커밋의 빌드 캐시를 받아 다시 빌드하지 않음. `--shard`로 둘로 나눔 |
| `perf` | `build perf` | size-limit, Web Vitals, Lighthouse CI |
| `visual` | `build visual` | Playwright Docker 이미지 안 |

- 캐시: pnpm 저장소(setup-node), `.turbo/cache`(actions/cache, 작업별), `.next/cache`, Playwright 브라우저(버전별), 합성 시드 이미지. 토큰이 필요한 Turborepo 원격 캐시는 쓰지 않습니다.
- 같은 브랜치에 새로 푸시하면 이전 실행을 취소합니다(`concurrency`).
- 보고서: 커버리지 표는 작업 요약에 늘 쓰고, E2E 보고서·Lighthouse 보고서·시각 회귀 차이·커버리지 원본은 실패했을 때만 결과물로 올립니다(7일 보관).

## 오프라인·로컬 실행

- `next dev`가 `AGENTS.md`에 넣던 영어 안내 블록은 각 앱의 `next.config.ts`의 `agentRules: false`로 꺼 두었고, 그 내용은 `AGENTS.md` 맨 위에 한국어로 적었습니다.
- `.env` 없이 `pnpm install` → `pnpm dev`로 두 앱이 데모 데이터(PGlite 시드)로 돕니다. 프로덕션 빌드로 보려면 E2E 값(`apps/web/e2e/env.ts`의 `E2E_ENV`: 메모리 DB, `SEED_DEMO=1`, 개발용 비밀값)을 넣고 `pnpm build` 뒤 각 앱을 `start`합니다.
- 공개 사이트가 관리 화면(공개 API)에 8초 안에 닿지 못하면(꺼짐, DB 끊김, 시간 초과) 저장해 둔 사본 `apps/web/src/shared/api/snapshot/archive-snapshot.json`(공개 유물 300점의 목록·상세, 한국어·영어, 약 2.9MB, 서버에서만 읽음)으로 답하고 화면에 `role="status"` 안내를 띄웁니다. 검색·필터·정렬·더 보기도 사본에서 합니다. 사본으로 답한 결과는 몇 초만 캐시해, 관리 화면이 돌아오면 바로 원래 데이터로 돌아갑니다.
- 사본의 사진은 공개 사이트의 정적 타일(`/tiles/…`)을 가리켜 외부 연결 없이 보입니다. 시드 유물·해설을 바꾸면 시드로 띄운 관리 화면에서 사본을 다시 만듭니다: `PGLITE_DATA_DIR=memory:// pnpm dev:admin` 뒤 `pnpm --filter @rizer/web snapshot`(`ADMIN_URL`, 기본 `http://localhost:3000`).
- 글꼴 파일(woff2)은 저장소 `apps/<앱>/src/_app/fonts/<글꼴>/`(라이선스 `OFL.txt`, SIL OFL 1.1)에 있어 빌드할 때도, 방문할 때도 바깥에 요청하지 않습니다(1.5.4 전에는 `next/font/google`이 빌드 때마다 Google Fonts에서 받아 인터넷이 없으면 `pnpm build`가 실패했음).
  - 파일과 `apps/<앱>/src/_app/styles/fonts.css`는 `node scripts/fonts.mts --download`가 next/font/google과 같은 요청(같은 주소·User-Agent)으로 받아 만듭니다(글꼴을 바꿀 때만, 인터넷 필요). 그래서 글꼴 이름·굵기·`font-display: swap`·unicode-range 조각·파일이 예전과 바이트까지 같고, 대체 글꼴(`… Fallback`)은 예전 next/font/google 값입니다. 인자 없이 돌리면 파일·라이선스가 빠짐없는지만 봅니다(단위 테스트 `fonts.test.ts`).
  - Fontsource 패키지는 쓰지 않습니다: 한글 조각이 40~65% 커서 첫 화면 Lighthouse 성능이 0.9 아래로 떨어졌습니다.
  - 미리 받는 라틴 조각(전시실 제목 UnifrakturCook, 관리 화면 Sofia Sans·Geist Mono)은 각 앱의 `root-layout.tsx`에서 `next/font/local`로 불러옵니다(값은 글자 그대로).
  - 확인: `pnpm check offline`(`scripts/offline-build.mts`)이 바깥 연결을 운영체제 수준에서 막고(macOS `sandbox-exec`, Linux `unshare --net`에서 loopback만 켬) 실제로 막혔는지 먼저 확인한 뒤 두 앱을 `turbo run build --force`로 빌드합니다. Turbopack(Rust)의 요청까지 막으려고 Node 안이 아니라 운영체제에서 막습니다. CI는 `offline` 작업에서 Ubuntu의 사용자 네임스페이스 제한을 풀고 돌립니다.
- Sentry는 DSN이 있을 때만 켜지고, 보내기에 실패해도 화면에 영향을 주지 않습니다.
- 이미지 저장소(시드 타일, R2·Blob)에 닿지 못하면: `@rizer/domain`의 `imageSources`가 정한 순서(카드 썸네일 → 미리보기 → LQIP, 큰 사진 미리보기 → LQIP)로 바꿔 그립니다(`showNextImage`). 서버에서 그린 사진이 하이드레이션 전에 실패하면 `onError`가 불리지 않으므로 ref 콜백에서 `recoverBrokenImage`로 한 번 더 확인합니다. 딥줌 뷰어는 설명 파일(`open-failed`)이나 타일(`tile-load-failed`)을 받지 못하면 미리보기 → LQIP를 한 장짜리 이미지(`type: "image"`)로 다시 열고 안내를 띄웁니다. 주석 좌표는 원본 크기 기준(`imageRectToViewport`)이라 그대로 맞습니다.
- 운영 DB(`DATABASE_URL`, Neon)에 닿지 못하면 관리 화면은 읽기 전용 데모 모드로 엽니다(`src/db/server.ts`의 `getDbMode`·`getConsoleDb`, `src/db/health.ts`).
  - 판정: 연결 하나짜리 가벼운 클라이언트로 `select 1`을 보내 3초(`DB_PROBE_TIMEOUT_MS`) 안에 답이 없으면 데모 모드. 결과는 15초(`DB_MODE_TTL_MS`) 기억하고 동시에 온 요청은 한 번만 확인합니다. DB가 돌아오면 다음 확인에서 원래대로 돌아갑니다. PGlite(로컬)는 늘 원래대로입니다.
  - 데이터: 메모리 PGlite에 시드(유물 300점·해설·주석)와 게스트 계정만 넣습니다. 전시실 사본도 같은 시드에서 만들므로 같은 데이터입니다(`src/db/demo-data.test.ts`가 유물·이름·주석을 사본과 비교).
  - 화면: 콘솔 위쪽과 로그인 화면에 `role="status"` 안내, 저장·삭제 단추는 꺼진 채 `aria-describedby`로 이유를 잇고, 큐레이터 로그인도 꺼집니다. 서버 쪽에서도 `getEditor`가 데모 모드면 거절합니다.
  - 읽기(로그인·목록·상세·주석)만 데모 DB를 씁니다. 공개 API는 지금처럼 운영 DB만 읽어 실패하고, 전시실이 자기 사본으로 대신합니다(데모 데이터를 전시실 캐시에 남기지 않음).
  - E2E: 같은 관리 화면 빌드를 아무도 듣지 않는 로컬 PostgreSQL 주소(`DEAD_DATABASE_URL`)로 3183에 띄워 `offline.spec.ts`가 봅니다.
- 관리 화면의 주석 편집기는 타일을 받지 못하면 저해상도로 바꿔 열지 않고(영역 좌표가 어긋날 수 있음) 안내(`role="alert"`)를 띄우고 영역 그리기를 막습니다.
- 로컬·E2E의 관리 화면은 PGlite(같은 프로세스 안의 DB)라 끊길 일이 없습니다. 운영 DB(Neon)가 끊기면 위의 읽기 전용 데모 모드로 열리고, 공개 API는 실패해 공개 사이트가 자기 사본으로 이어 갑니다.
- 딥줌 뷰어에서 확대·이동하다 도구 막대·이동 버튼·미니맵 밑으로 들어간 주석 번호는 숨깁니다(가려진 채 초점을 받거나 누를 자리가 모자라지 않게, KWCAG 2.4.11·2.5.8). 그 주석은 투어 버튼과 해설의 주석 목록으로 고릅니다.

## 코드 주석

실행 소스(두 앱의 `src`, `packages/{domain,storage,tiles}/src`)에는 처음 읽는 사람도 따라올 수 있게 설명 주석을 답니다(1.6.6에서 269개 파일).

- 기준(2026-12-08): 줄 위 주석은 의미 있는 줄(왜·규칙·주의점·낯선 문법)에만 답니다. 단순 대입·단순 import·이름만 봐도 아는 줄에는 달지 않습니다. 데이터·생성 파일(시드, JSON, 마이그레이션, 글꼴 CSS 등)은 파일 맨 위 설명만 둡니다. 이미 있는 주석은 그대로 두고, 새로 쓰거나 고치는 코드에만 적용합니다.

- 파일 맨 위: 이 파일이 무엇이고 왜 있는지. 함수·타입 위: 무엇을, 왜(`/** */`로 써서 편집기의 말풍선에 보이게). 줄 위: 그 문법이 무엇이고 왜 이렇게 썼는지
- 까닭이 있는 코드(겪었던 문제, 숫자의 근거, KWCAG 항목)는 주석에 그 까닭을 남깁니다. 코드를 고치면 주석도 함께 고칩니다
- JSX의 자식 자리에는 `{/* */}`로 씁니다(`//`로 쓰면 글자가 화면에 그려집니다). `eslint-disable-next-line`과 그 대상 줄 사이에는 주석을 끼우지 않습니다(규칙 끄기가 듣지 않습니다)
- 번들러가 읽는 주석(`/*turbopackIgnore: true*/`)과 린트 지시 주석은 지우지 않습니다. 빈 `catch` 블록에는 왜 비워 두는지 주석을 둡니다(없으면 ESLint `no-empty`)
- 주석만 고친 변경은 주석을 뺀 컴파일 결과가 전과 같아야 합니다
- 생성 파일(글꼴 CSS, 마이그레이션, 사본 JSON), 시드 자료(`packages/domain/src/seed`), `packages/ui`의 shadcn 컴포넌트, 테스트·스토리, 설정·스크립트는 기존 주석을 그대로 둡니다

## React 문법 규칙

- **effect가 값을 "읽기만" 할 때는 `useEffectEvent`:** 리스너 안에서 최신 props·상태를 읽되 그 값이 바뀔 때 effect를 다시 돌릴 필요가 없으면 Effect Event로 뺍니다(딥줌 뷰어의 주석 번호 얹기, 주석 편집기의 단축키, `useScrollFrame`). `eslint-disable react-hooks/exhaustive-deps`로 의존성을 숨기지 않습니다
- **의존성 배열에는 객체 대신 값:** 서버가 다시 보낸 props 객체는 내용이 같아도 새 객체입니다. `const { dziUrl, width } = image`처럼 꺼낸 값을 넣습니다
- **요소가 붙을 때 할 일은 ref 콜백의 정리 함수:** 요소 하나에 리스너를 달고 떼는 일은 `useRef` + `useEffect` 대신 ref 콜백이 돌려주는 정리 함수로 씁니다(커서 점). 함수는 컴포넌트 밖에 둡니다
- **브라우저에서만 아는 값은 `useSyncExternalStore`:** 주소의 쿼리, html에 붙인 표시는 `useClientValue`(전시실 `shared/lib/hooks`)로 읽어 서버 HTML과 어긋나지 않게 합니다
- **스크롤에 맞춰 고치는 화면은 `useScrollFrame`:** 한 프레임에 한 번만 계산합니다(메뉴 진행선, 스크롤 문장)
- React Compiler가 켜져 있어(`reactCompiler: true`) `useMemo`·`useCallback`은 거의 쓰지 않습니다. 정렬은 `toSorted`, 타입은 단언(`as`) 대신 `instanceof`·`in`·검증 함수로 좁힙니다

## 성능 측정

첫 화면의 Lighthouse 12 결과입니다. 로컬 프로덕션 빌드에서 3회 재어 성능 점수의 중앙값을 적었습니다(2026-11-08). 로컬과 운영의 값은 서로 비교하지 않습니다.

| | 모바일 성능 | 모바일 LCP | 데스크톱 성능 | 데스크톱 전송량 | 권장사항 |
|---|---|---|---|---|---|
| 고치기 전 | 58 | 8.9초 | 92 | 1707KB | 93 |
| 고친 뒤 | 57 | 8.9초 | 93 | 1077KB | 96 |

- 고친 것: 히어로의 나머지 슬라이드와 첫 화면 아래 카드를 미리 받지 않음, 첫 사진에 `fetchpriority="high"`, 파비콘 추가.
- 운영(Vercel) 첫 화면, 2026-11-10, 3회 중앙값: 모바일 성능 95(LCP 2.3초), 데스크톱 100, 접근성 100, 권장사항 96, SEO 100. 같은 날 배포 전 0.4.0 운영은 모바일 63, 데스크톱 93이었습니다.
- 로컬 측정에서는 모바일 점수가 달라지지 않았습니다. Lantern 모의 측정에서는 한글 글꼴(Pretendard 조각 27개, 약 720KB)이 가장 큰 비용입니다. 스로틀 없이 잰 실제 첫 페인트는 0.2초입니다.

## RSS 피드

- 주소: 전시실 `/feed.xml`(RSS 2.0, `language` ko). 어드민은 피드가 없습니다.
- 내용: 최근에 수정한 유물 30건(`getArtifacts()`의 `updatedAt` 내림차순)과 변경 기록(릴리스) 전체를 합쳐 최신 순으로 50건. 유물 항목의 guid는 `주소#갱신시각`이라 수정되면 새 소식으로 보입니다. 변경 기록 항목은 GitHub 릴리스 주소(`/releases/tag/vX.Y.Z`)를 링크와 guid로 씁니다.
- 구현: `apps/web/src/app/feed.xml/route.ts`(요청 때 만듦, `connection()` 뒤 — sitemap.ts와 같은 이유), 순수 함수는 `apps/web/src/shared/feed/`(`rss.ts` XML 만들기, `changelog.ts` CHANGELOG 읽기). 자동 발견 링크는 `_app/layouts/root-layout.tsx`의 `alternates.types`입니다.
- 오프라인: `getArtifacts()`가 관리 화면에 닿지 못하면 저장해 둔 사본으로 답하므로, 피드도 외부 연결 없이 나옵니다(`e2e/feed.spec.ts`의 "관리 화면이 꺼졌을 때").
- 변경 기록 사본: 서버리스 함수에는 앱 폴더 밖 `CHANGELOG.md`가 없어 `changelog-entries.json`을 커밋해 둡니다. **CHANGELOG.md를 고치면 `pnpm --filter @rizer/web changelog`를 돌려 사본도 커밋**합니다. `changelog.test.ts`가 둘이 같은지 봅니다.
- 검증: 단위 테스트(XML 이스케이프·필수 요소·날짜·변경 기록 읽기·사본 일치), E2E(`feed.spec.ts`: 200·`application/rss+xml`·항목 20~50건·절대 주소·최신 순·자동 발견 링크·홈 `h1` 하나). 외부 피드 검증기(W3C Feed Validation Service)로 운영 주소를 한 번 확인할 수 있습니다.

## 사라진 유물 연재

화면은 `apps/web/src/_pages/lost`, 글은 `entities/lost/model/stories.ts`입니다. 유물 상세도 같은 글 목록을 보고 그 회로 잇습니다.

- 회 하나가 유물 하나를 다루고, 유물의 slug를 주소로 씁니다. 사진은 그 유물의 것을 빌리며 대신 쓴 소장품임을 늘 밝힙니다.
- 확인된 기록과 전하는 이야기를 문장에서 나눠 적고, 기댄 문헌을 `sources`에 남깁니다. 한국어와 영어를 함께 씁니다(단위 테스트가 확인).
- 글이 길어 서버 컴포넌트에서만 가져오고, 화면에는 그 언어의 글만 넘깁니다.

## 유물 감정 미션

`apps/web/src/_pages/appraisal`. 자료는 `model/missions.ts`, 확대 판정과 기록은 `model/inspect.ts`입니다.

- 미션은 이미 있는 유물의 사진을 빌려 씁니다(`slug`가 유물의 slug). 타일이나 DB를 더하지 않습니다.
- 단서는 영역이 80% 넘게 보이고 화면의 가로나 세로를 절반 넘게 채울 만큼 확대한 채 멈췄을 때 드러납니다(`inspects`). 사진 전체를 볼 때 드러나지 않도록 영역의 가로세로는 50보다 작게 잡습니다.
- 새 미션을 넣을 때는 연대와 쓰임을 소장처의 목록에서 확인하고, 사진에서 보이지 않는 것은 단서로 쓰지 않습니다. 대체 텍스트(`look`)에는 생김새만 적어 답을 미리 알려 주지 않습니다. 단서 영역은 미리보기 사진에 겹쳐 그려 자리를 확인합니다.
- 감정 결과는 `localStorage`의 `rizer.appraisals`에만 남습니다.

## 알려진 함정

| 증상 | 원인 | 해결 |
|---|---|---|
| 개발 서버에서 타일이 404 | HMR로 모듈이 다시 로드되면 `globalThis`에 남은 스토리지 인스턴스가 옛 클래스라 `instanceof`가 틀림 | `/files` 라우트는 `driver` 값으로 판단 |
| 없는 유물인데 상태 코드 200 | Suspense 안에서 스트리밍 중에 `notFound()`가 나오면 상태 코드를 바꿀 수 없음 | 404 화면과 `noindex`가 나오므로 그것으로 확인 |
| 서버 렌더링된 아카이브 목록이 비어 있음 | 스토어를 effect로 채우면 서버 렌더링보다 늦음 | `ArchiveHydrator`·`TourSync`가 처음 마운트할 때 바로 dispatch |
| 개발 모드에서 안내 투어 버튼이 사라짐 | StrictMode가 effect를 떼었다 붙일 때 정리 함수가 주석 목록을 비움 | 붙일 때마다 다시 넣음(`TourSync`) |
| CI에서 공개 사이트 빌드가 404로 굳을 것 같음 | 빌드 때는 관리 화면이 꺼져 있음 | 연결 실패는 `"offline"`으로 구분하고 몇 초만 캐시 |
| CI 빌드만 `Route "/": encountered uncached or runtime data during prerendering` | 관리 화면이 꺼져 있으면 목록을 몇 초만 캐시해 요청 때 데이터가 되는데, Suspense 밖에서 읽음. 로컬은 `.next/cache`에 남은 데이터 때문에 드러나지 않음 | 데이터를 읽는 부분을 Suspense 안에 둔다(`HomePage`의 `Exhibition`). 확인은 `.next`를 지우고 빌드 |
| 운영에서만 주석 편집기가 "does not allow unsafe-eval" | Annotorious 번들 안의 PixiJS가 eval을 씀. 개발 모드 CSP는 eval을 허용해 드러나지 않음 | 관리 화면 CSP에만 `allowEval`. E2E가 주석 편집기의 페이지 오류를 확인한다 |
| 운영에서 저장해도 공개 사이트가 그대로 | 알림은 닿지만, 공개 사이트가 다시 그릴 때 CDN에 남은 공개 API의 옛 응답(`s-maxage=60`)을 읽음 | 공개 API는 `no-store`. 캐시는 공개 사이트의 `use cache` + 태그가 맡는다. 알림도 저장 요청 안에서 기다린다(최대 4초) |
| Vercel 배포에서만 CSP에 공개 사이트 주소가 빠짐 | Vercel이 Turborepo로 빌드하면 `turbo.json`에 적지 않은 환경 변수는 빌드에 넘어가지 않음 | 빌드 때 읽는 변수(`next.config.ts`의 CSP 등)는 `turbo.json`의 `build.env`에 적는다 |
| 정적 데모 빌드에서 `.demo` 파일이 내보낸 값이 undefined | `*.demo.ts(x)`에서 `"./같은-이름"`을 다시 내보내면 데모 빌드는 그 이름으로 `.demo` 파일 자신을 고름 | `.demo` 파일에는 값을 직접 두고(메타데이터 등), 원본과 함께 쓸 것은 다른 이름의 모듈로 뺀다(`snapshot-search.ts`) |
| 정적 데모 빌드가 `force-static` 오류로 멈춤 | 정적 내보내기는 GET 라우트(사이트맵·피드·공유 이미지)에 `dynamic`·`revalidate`·`generateStaticParams` 중 하나를 요구하는데 앞의 둘은 Cache Components와 함께 못 쓰고 다시 내보낼 수도 없음 | 데모 빌드는 Cache Components를 끄고, 라우트는 `staticRouteParams`·`generateOgParams`(데모에서만 함수)를 `generateStaticParams`로 내보낸다 |
| 영어판에 한국어 해설이 나옴 | 시드 한국어를 고치면 번역 대조가 어긋나 해당 필드는 한국어로 남음(의도한 동작) | 시드를 고칠 때 `packages/domain/src/seed/en`의 번역도 맞춘다 |
| 라우트 파일을 옮긴 뒤 `.next/dev/types`에서 타입 오류 | 옛 경로의 생성 타입이 남음 | `apps/web/.next/dev`를 지우고 다시 검사 |
| 운영 404 화면 제목이 사이트 기본 제목으로 나옴 | `metadata`는 루트 `app/not-found`만 지원. 언어별 라우트 그룹의 not-found에서 내보낸 값은 운영의 미리 그린 404 셸에 빠짐(로컬 `next start`에서는 우연히 보임) | `NotFoundScreen`이 `document.title`을 맞춘다. `<title>`을 새로 그리면 제목 요소가 두 개가 됨 |
| 스크립트(tsx)에서 top-level await 오류 | `apps/admin`은 CommonJS 패키지 | 스크립트는 `.mts`로 작성 |
| 저장 중 연결이 끊기면 화면 전체가 오류 화면으로 바뀌고 편집 내용이 사라짐 | React 19는 `startTransition`·`useActionState` 안에서 던진 오류를 가장 가까운 오류 경계로 보냄 | 버튼 액션은 `useGuardedAction`, 화면 폼은 `usePageForm`이 잡아 알림으로 바꾼다. 서버 액션의 `redirect()`는 브라우저에서 액션 Promise의 거부로 오므로 `unstable_rethrow`로 다시 던진다 |
| 테스트가 끝난 뒤 목이 한 번 더 불려 실패 | `beforeEach(() => mock.mockReset())`처럼 함수를 돌려주면 Vitest가 정리 함수로 여겨 테스트 뒤에 부른다 | `beforeEach(() => { mock.mockReset(); })`처럼 중괄호로 감싼다 |
| axe `label-content-name-mismatch`(KWCAG 6.5.3) | 보이는 글자가 접근 이름에 낱말로 들어 있어야 한다. 숫자에 붙인 "1쪽"은 "1"을 낱말로 품지 않는다 | 이름을 "1 쪽"처럼 띄우거나, aria-label 대신 보이는 글자 + 화면 낭독기용 글자(sr-only)로 이름을 만든다 |
| 스토리에서 서버 액션 모듈을 불러오다 실패 | `"use server"` 모듈이 서버 전용 코드(`server-only`, DB)를 불러온다 | `sb.mock(import("…/actions.ts"))`와 같은 폴더의 `__mocks__/actions.ts` |
| 셀렉트만 바꾸면 폼의 `onChange`가 불리지 않음 | Base UI Select는 값을 바꿔도 숨은 input에 change 이벤트를 내보내지 않는다(체크박스는 내보냄) | 폼 전체의 변경을 셀 때는 Select에 `onValueChange`도 단다 |
| E2E에서 요청 제한을 다 쓰면 다른 테스트의 검색까지 429 | 제한은 IP마다 세고, 테스트는 모두 같은 IP다 | 한도를 다 쓰는 테스트는 `x-forwarded-for`로 다른 IP를 보낸다(로컬 `next start`는 받은 값을 그대로 쓴다) |
| effect 안에서 읽는 값이 옛 값 | 의존성 배열에서 뺀 값은 effect를 만든 때의 값으로 굳는다 | 읽기만 하는 값은 `useEffectEvent`로 뺀다(위 [React 문법 규칙](#react-문법-규칙)) |
| 첫 화면 HTML이 유물 수만큼 커짐 | 서버 컴포넌트가 클라이언트 컴포넌트에 넘긴 props는 HTML에 글자로 실린다 | 필요한 만큼만 줄여 넘긴다(`_pages/home/model.ts`의 `toRealmSummaries`·`toTimelineItem`) |
| 주석 개수가 0으로 나옴 | 서브쿼리 안의 `artifacts.id`가 따옴표 없는 `"id"`로 그려져 `annotations.id`로 읽힘 | 테이블 이름을 직접 씀(`repository.ts`) |

## 품질 예산

- **번들 크기:** `pnpm --filter @rizer/web size`가 공개 사이트 전체 JS 485 kB, CSS 96 kB(gzip)를 넘으면 실패합니다. 기준은 `.size-limit.json`에 있습니다. 0.6.0에서 화면 전환(SSGOI, 약 32 kB)을 넣으며 440 kB에서 470 kB로, 1.5.1에서 RTK Query(약 15.5 kB)를 넣으며 480 kB로 올렸습니다. 1.14.0에서 연재 화면을 더하며 485 kB로 올렸습니다. 1.7.0에서 SSGOI를 React `<ViewTransition>`으로 바꿔 그만큼 줄었습니다. 첫 화면 속도는 Lighthouse CI 기준을 그대로 지킵니다.
- **번들 분석:** `pnpm --filter @rizer/web analyze`·`pnpm --filter @rizer/admin analyze`가 어떤 모듈이 어느 경로의 번들에 실리는지 보여 주는 화면을 띄웁니다. Turbopack 빌드라 webpack용 `@next/bundle-analyzer`는 쓰지 않고 Next.js 내장 `next analyze`를 씁니다(결과만 저장하려면 `--output`).
- **Lighthouse:** `pnpm --filter @rizer/web lhci`가 공개 사이트의 첫 화면·유물 목록·엑스칼리버 상세·영문 첫 화면이 데스크톱 기준 성능 90·접근성 100·권장 사항 95·SEO 90점, LCP 2.5초·TBT 200ms·CLS 0.1 이하인지 3번씩 재서 확인합니다. 기준은 `lighthouserc.json`에 있습니다.
- **접근성 린트:** `eslint-config-next`는 jsx-a11y 규칙을 몇 개만 켭니다. 플러그인은 이미 등록되어 있어 `eslint.config`에서 recommended 규칙만 더해 모두 켭니다.

공개 사이트는 어드민 API에서 유물을 읽으므로 Lighthouse는 `apps/web/scripts/lighthouse-servers.sh`로 E2E와 같은 포트·환경 값(`e2e/env.ts`)에서 두 앱을 함께 띄웁니다. 실행 값은 스크립트가 기본으로 넣지만 `NEXT_PUBLIC_ARCHIVE_API_URL`은 빌드할 때 굳으므로, 로컬에서는 `pnpm check build perf`로 같은 값으로 빌드하고 잽니다(CI도 같음). 보고서는 `apps/web/.lighthouseci`에 파일로만 남기고(`upload.target: filesystem`), CI는 실패했을 때만 결과물로 올립니다.

유물 상세의 딥줌 뷰어(OpenSeadragon)는 캔버스로 그립니다(`drawer: "canvas"`). 기본인 WebGL 그리기는 GPU가 없는 CI 러너에서 소프트웨어 WebGL로 타일 텍스처를 올려 TBT가 230\~370ms까지 나왔고, 데스크톱 설정은 CPU를 감속하지 않아 같은 코드에서도 러너의 CPU 성능(benchmarkIndex 약 2400\~4000)에 따라 성능 점수가 0.81~0.99로 갈렸습니다. 캔버스로 바꾼 뒤(1.0.1)에는 느린 러너(약 2500)에서도 TBT 0ms·성능 1.0입니다. 상세의 TBT 기준은 그때 둔 400ms 그대로입니다.

CI에서 점수가 흔들리면 업로드된 Lighthouse 보고서에서 `environment.benchmarkIndex`(러너의 CPU 성능)와 `bootup-time`(스크립트별 CPU 시간)을 먼저 봅니다. 코드가 같은데 점수만 다르면 러너 차이입니다.

두 검사 모두 프로덕션 빌드가 먼저 있어야 하며, CI는 빌드 뒤에 돌립니다.

## 모니터링

공개 사이트(`apps/web`)는 `apps/web/src/instrumentation-client.ts`에서 `shared/lib/monitoring`을 켜고, Sentry와 web-vitals는 나중에 따로 받습니다. Sentry는 페이지를 다 받은 뒤(load) 브라우저가 한가할 때 받고, load가 10초 안에 오지 않으면 그때 바로 받습니다.

| 환경 변수 | 내용 |
| --- | --- |
| `NEXT_PUBLIC_SENTRY_DSN` | 있으면 처리하지 못한 오류와 나쁜(poor) Web Vitals를 Sentry로 보냅니다. 없으면 Sentry를 번들에 넣지 않고, 개발 모드에서 Web Vitals를 콘솔에만 찍습니다 |

- Sentry에는 오류 내용만 보내고 사용자 정보·쿠키·헤더·쿼리 문자열, 방문 기록(세션), 이동·클릭 기록(브레드크럼), 콘솔 기록은 모으지 않습니다. 오류에 붙는 콜백 인수, Error가 아닌 일반 객체로 거부된 Promise의 필드 값(`extra.__serialized__`), 주소의 `#` 뒤도 보내기 전에 지웁니다. Sentry를 받기 전에 난 오류는 20개까지 모아 두었다가 처리되지 않은 오류로 보냅니다.
- 쓰는 함수만 `sentry.ts`에서 다시 내보내 약 31 kB(gzip)로 받습니다. 모듈 전체를 불러오면 리플레이·피드백까지 들어가 140 kB가 됩니다.
- 브라우저 오류만 모읍니다. 서버에서 난 오류는 호스팅(Vercel 등)의 로그로 확인합니다.

## 의존성 갱신 (Dependabot)

`.github/dependabot.yml`이 npm 패키지와 GitHub Actions를 매주(월요일 09:00, 한국 시각) 확인하고, 개발용 패키지(`dev-tools`)와 `@aws-sdk/*`(`aws-sdk`, 한쪽만 올리면 `@smithy/core`가 두 벌이 되어 타입 검사가 깨짐)는 각각 한 PR로 묶습니다. 봇 PR은 그대로 병합하지 않고 같은 변경을 ryushin01 커밋으로 다시 만들어 병합한 뒤 원래 PR은 사유 댓글과 함께 닫습니다. 아래 패키지는 주 버전 갱신을 받지 않습니다.

| 패키지 | 이유 |
| --- | --- |
| `typescript` | typescript-eslint가 TypeScript 7을 지원하지 않습니다. 도구는 6, 타입 검사는 별칭 패키지 `typescript-7`(tsc7)로 합니다 |
| `eslint` | `eslint-config-next`(Next.js 16.5)가 ESLint 9를 기준으로 합니다 |
| `@types/node` | 실행 환경이 Node.js 24(`.node-version`)라 타입도 24에 맞춥니다 |
| `postgres` | postgres.js 4는 매개변수 타입·트랜잭션 동작이 바뀌었고 Drizzle 지원이 확인되지 않았습니다. CI는 PGlite로 돌아 운영 드라이버를 검증하지 못하므로, 올릴 때는 Neon에 붙여 직접 확인합니다 |

## 커밋 제목의 옛 관례

새 PR은 `AGENTS.md`의 표준 형식(`feat: … (1.3.0)`)으로 씁니다. 지난 기록에는 다른 모양이 섞여 있습니다.

- 기능 PR은 타입 없이 버전을 괄호 없이 붙였습니다. 예: `유물 300점으로 늘리기 1.2.0: 새 유물 100점, …`
- 타입을 쓴 PR도 버전을 괄호 없이 끝에 붙였습니다. 예: `fix: 딥줌 뷰어를 캔버스로 그려 CI Lighthouse 점수가 러너에 따라 떨어지던 문제 1.0.1`
