# Rizer — The Artifact Archive

[![CI](https://github.com/ryushin01/Rizer-The-Artifact-Archive/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ryushin01/Rizer-The-Artifact-Archive/actions/workflows/ci.yml)
![version](https://img.shields.io/badge/version-1.14.0-e2283c)
![Storybook](https://img.shields.io/badge/Storybook-11-FF4785?logo=storybook&logoColor=white)

엑스칼리버, 성배, 묠니르, 여의봉 같은 세계 곳곳의 전설이나 판타지 속에 등장하는 유물 300점을 고해상도 딥줌으로 확대해 보고, 사진의 부분마다 달린 해설을 읽는 온라인 전시실입니다. 큐레이터는 관리 화면에서 유물·해설·이미지 주석을 편집합니다.

**[전시실 보기](https://rizer-web-ryushin01.pages.dev/)** · **[관리 화면 보기](https://rizer-admin-ryushin01.pages.dev/login)**: 로그인 화면에서 **게스트로 둘러보기**를 누르면 읽기 전용으로 들어갑니다. · **[디자인 시스템(Storybook)](https://rizer-web-ryushin01.pages.dev/storybook/)**

> **프로젝트 상태:** 포트폴리오 프로젝트입니다. 전설 속 유물은 실물이 없으므로, 모습이 닮은 실제 소장품의 공개 도메인(CC0) 사진을 빌려 쓰고, 출처는 아래 [출처](#출처)에 밝힙니다. 해설·주석·합성 이미지는 이 프로젝트에서 새로 만들었습니다.

## 목차

- [핵심 화면](#핵심-화면)
- [주요 기능](#주요-기능)
- [기술 스택](#기술-스택)
- [시작하기](#시작하기)
- [프로젝트 구조](#프로젝트-구조)
- [문서](#문서)
- [웹 폰트](#웹-폰트)
- [출처](#출처)

## 핵심 화면

사진은 [메트로폴리탄 미술관](https://www.metmuseum.org/hubs/open-access)·[클리블랜드 미술관](https://www.clevelandart.org/open-access) Open Access(CC0)이고, 계정·주석은 개발용 시드 데이터입니다.

### 공개 사이트

| 첫 화면                                                                                       | 컬렉션                                                                          |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| ![LEGENDS ARCHIVED 제목과 대표 유물 사진이 천천히 확대되는 첫 화면](docs/images/web-hero.jpg) | ![전설 유물 카드가 가로로 이어지는 컬렉션 섹션](docs/images/web-collection.jpg) |

| 딥줌 뷰어와 주석                                                                                                                | 합성 이미지(천부인)                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| ![성배 사진의 포도 덩굴 부분으로 확대하고 오른쪽에 해설을 보여 주는 유물 화면, 왼쪽 아래 이동 버튼](docs/images/web-viewer.jpg) | ![검·거울·방울 사진 세 장을 이은 10199px 합성 이미지와 주석 번호](docs/images/web-composite.jpg) |

| 전승 지도                                                                                                          | 영어판                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| ![어두운 점 지도 위에 켈트·그리스·중국 등 열 개 전시실의 이름과 유물 수가 놓인 전승 지도](docs/images/web-map.jpg) | ![엑스칼리버의 십자형 코등이 주석으로 확대하고 오른쪽에 영어 해설을 보여 주는 영어판 유물 화면](docs/images/web-english.jpg) |

| 전시실                                                                                         | 연표                                                                                                  |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| ![열 개 전시실의 이름과 유물 수, 대표 유물 이름이 놓인 전시실 목록](docs/images/web-realms.jpg) | ![시대 필터와 함께 유물이 문헌에 처음 기록된 때를 가로로 잇는 연표](docs/images/web-timeline.jpg) |

| 아카이브 검색                                                                                              | 주석까지 찾는 검색                                                                                        |
| ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| ![북유럽·게르만 신화 전시실로 거른 유물 18점의 카드 목록과 열 개 전시실 필터](docs/images/web-archive.jpg) | ![검색어 무지개로 이름이 아니라 주석 본문이 맞은 유물 3점을 찾은 아카이브](docs/images/web-search.jpg) |

| 유물 감정 미션 |
|---|
| ![안티오크 성배 사진을 크게 확대한 왼쪽 화면과, 오른쪽에 최후의 만찬의 잔이라는 의뢰인의 말, 찾은 단서, 감정 버튼](docs/images/web-appraisal.jpg) |

| 사라진 유물 연재 |
|---|
| ![싸움터에 들고 나간 십자가라는 제목과 글, 오른쪽에 참 십자가 성유물함 사진과 대신 쓴 소장품이라는 설명](docs/images/web-lost.jpg) |

| 입장 화면                                                          | 모바일                                                                                                               |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| ![RIZER와 ARCHIVE 사이의 붉은 입장 버튼](docs/images/web-gate.jpg) | <img src="docs/images/web-mobile.jpg" alt="모바일의 엑스칼리버 딥줌 뷰어와 주석 번호, 아래쪽 이동 버튼" width="220"> |

### 관리 화면

| 로그인                                                                         | 대시보드                                                                                                                                         |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| ![큐레이터 로그인과 게스트로 둘러보기 버튼이 있는 로그인 화면](docs/images/admin-login.jpg) | ![위쪽 메뉴 막대와 아래쪽 Dock 사이에 유리 질감 숫자 위젯, 가운데 큰 인사말, 오른쪽 전시실 폴더가 놓인 대시보드](docs/images/admin-dashboard.jpg) |

| 유물 목록                                                                                               | 유물 편집                                                                         |
| ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| ![검색어·전시실·상태 필터, 고른 유물을 한꺼번에 공개·비공개하는 막대, 유물 300점의 사진·전시실·종류·주석 수·공개 상태 표](docs/images/admin-artifacts.jpg) | ![엑스칼리버의 이름·전시실·해설·사진 정보를 고치는 유물 편집 폼](docs/images/admin-edit.jpg) |

| 주석 편집기                                                                                                            |
| ---------------------------------------------------------------------------------------------------------------------- |
| ![방패 사진 위에 영역을 그리고 오른쪽 목록에서 제목·설명·좌표를 고치는 주석 편집기](docs/images/admin-annotations.jpg) |

### 공개 데모

**공개 데모(Cloudflare Pages):** 2026-12-06부터 서버 없는 정적 데모로 운영합니다. 전시실은 시드 유물 300점(한국어·영어) 사본으로 모든 화면·검색·딥줌·주석 투어가 되고, 관리 화면은 이 브라우저 안의 게스트 세션으로 대시보드·목록(검색·필터·쪽)·편집·주석 화면을 둘러봅니다. 저장·삭제·업로드·공개 전환은 게스트처럼 거절되고, 큐레이터 로그인·캐시 비우기·초안 미리보기는 서버 모드(`NEXT_PUBLIC_DEMO` 없이 빌드)에서만 됩니다. 로그아웃하면 데모 세션이 지워집니다. 자세히: [배포](docs/DEPLOYMENT.md).

**RSS 피드:** 유물 추가·수정 소식과 변경 기록(릴리스)을 [`/feed.xml`](https://rizer-web-ryushin01.pages.dev/feed.xml)(RSS 2.0, 한국어, 최근 50건)로 냅니다. 사이트 `<head>`에 자동 발견 링크가 있어 피드 리더에 사이트 주소만 넣어도 찾습니다.

## 주요 기능

| 영역        | 내용                                                                                                                                                                                                                                        |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 공개 사이트 | 입장 화면, 스크롤 연출(고정 문장·컬렉션·열 개 전시실·전승 지도·시대별 첫 기록 연표(고른 시대를 아카이브에서 이어 보기)·질문), 아카이브 검색(이름·해설·주석 본문까지, 주석에서 맞은 결과는 그 주석으로 바로 열기, 맞은 글자 강조, 전시실·종류·시대·정렬, 주소 동기화, 24점씩 "더 보기", 최근 본 유물(이 브라우저에만 저장)), 유물 감정 미션(`/appraisals`, 사진을 확대해 단서를 찾고 의뢰인의 말이 맞는지 가리기, 여덟 편), 사라진 유물 연재(`/lost`, 마지막으로 본 기록을 따라가는 글 여덟 회), 영어판(`/en`, 유물 300점 해설·주석 번역), 유물 카드 사진이 딥줌 뷰어로 커지는 화면 전환 |
| 딥줌 뷰어   | DZI 타일, 키보드 확대·이동, 끌기 없이 누르는 이동 버튼, 주석 번호 버튼, 안내 투어(자동 재생·멈춤), 주석 바로가기 링크(`?note=N`), 미니맵, 전체 화면, 유물별 공유 이미지                                                                     |
| 관리 화면   | 유물 목록(검색·전시실·상태, 30점씩 쪽 나누기), 유물 작성·수정·공개·삭제, 원본 업로드와 타일 생성(카드용 썸네일 포함), 주석 편집기(끌어서 그리기 + 키보드용 '보이는 영역으로 추가'·숫자 입력, 실행 취소·다시 실행, W3C Web Annotation JSON 내보내기·가져오기), 비공개 유물을 공개 사이트에서 미리 보기(서명한 10분짜리 링크), 편집 충돌 막기(다른 곳에서 먼저 저장했으면 덮어쓰지 않음), 저장하지 않고 떠날 때 확인, 게스트(읽기 전용) 계정 |
| 연동        | 관리 화면에서 저장하면 공개 사이트 캐시를 바로 비운다(캐시 태그, 알리지 못하면 성공 안내에 "아직 반영되지 않았다"를 덧붙임). 브라우저 검색은 공개 사이트의 캐시를 거치고, 공개 API와 검색 API는 IP마다 요청 수를 제한한다 |
| 접근성      | 본문 바로가기, 움직임 끄기(KWCAG 6.2.2), 색 대비 4.5:1, 폼 오류 연결·초점 이동, 두 앱의 스토리·E2E axe 검사, [KWCAG 2.2 점검 기록](docs/accessibility.md)                                                                                                                   |

## 기술 스택

![React, Next.js, TypeScript, Redux, styled-components, Tailwind CSS, PostgreSQL, pnpm, Vitest, Vercel, Cloudflare](https://skillicons.dev/icons?i=react,nextjs,ts,redux,styledcomponents,tailwind,postgres,pnpm,vitest,vercel,cloudflare)

| 구분        | 사용 기술                                                                                                                              |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 공통        | pnpm 워크스페이스 + Turborepo, Next.js 16 (App Router, Cache Components), React 19, TypeScript, zod                                    |
| 공개 사이트 | styled-components, Redux Toolkit + redux-saga, OpenSeadragon, React `<ViewTransition>`(화면 전환), UnifrakturCook·Song Myung·Nanum Myeongjo·Cormorant Garamond(영어판)·Nanum Gothic Coding |
| 관리 화면   | shadcn/ui(Base UI) + Tailwind CSS 4(데스크톱 모양: 메뉴 막대·Dock·유리 질감 위젯), Drizzle ORM + PostgreSQL(개발·테스트는 PGlite), Auth.js, Annotorious                              |
| 이미지·배포 | sharp(DZI 타일·미리보기·LQIP), Cloudflare Pages(정적 데모 3개 사이트), 서버 모드는 Vercel + Vercel Blob(S3 호환 R2 드라이버도 있음) |
| 품질        | ESLint(FSD 경계 규칙), Vitest + Testing Library + coverage-v8, redux-saga-test-plan, Storybook 11 스토리 테스트(두 앱, axe), Playwright E2E·시각 회귀·Web Vitals, eslint-plugin-jsx-a11y, size-limit, Lighthouse CI, GitHub Actions |
| 모니터링 | Sentry(DSN이 있을 때만), web-vitals |

## 시작하기

Node.js 24(`.node-version`)와 pnpm 12가 필요합니다.

```bash
pnpm install
pnpm dev           # 관리 화면 http://localhost:3000, 공개 사이트 http://localhost:3001
```

시드 유물 300점의 딥줌 타일은 저장소에 들어 있습니다. 관리 화면은 **게스트로 둘러보기**(읽기 전용) 또는 `curator@rizer.dev` / `rizer1234`(개발용)로 들어갑니다.

| 명령                               | 설명                                            |
| ---------------------------------- | ----------------------------------------------- |
| `pnpm check`                       | CI와 같은 검사를 모두(단계만: `pnpm check static unit`) |
| `pnpm typecheck` / `lint` / `test` | 타입 검사 / 린트 / 단위 테스트 (전체 앱·패키지) |
| `pnpm test:storybook`              | 두 앱의 모든 스토리를 Chromium에서 그리고 접근성 검사 |
| `pnpm e2e`                         | 두 앱을 프로덕션 빌드로 띄워 E2E 검사           |
| `pnpm --filter @rizer/web size` / `lhci` | 공개 사이트 번들 크기 / Lighthouse 기준 검사 (먼저 빌드 필요) |
| `pnpm --filter @rizer/web analyze` / `@rizer/admin analyze` | 앱별 번들 분석 화면(Turbopack `next analyze`, 빌드 결과물은 만들지 않음) |
| `pnpm build`                       | 프로덕션 빌드                                   |
| `pnpm tiles <원본> <출력 폴더>`    | 큰 원본을 로컬에서 딥줌 타일로 자르기           |
| `pnpm --dir apps/web screenshots` | README 화면 다시 찍기 (저장소의 시드 타일로 찍음) |

### 오프라인 동작

포트폴리오라 외부 API·DB·이미지 저장소가 끊겨도 화면이 비거나 깨지지 않게 했습니다. 판정 시간·구현·글꼴 관리 같은 자세한 내용은 [개발 가이드의 오프라인·로컬 실행](docs/DEVELOPMENT.md#오프라인로컬-실행)에 있습니다.

| 상황 | 동작 |
| --- | --- |
| 로컬 실행 | `.env`·DB·비밀값 없이 바로 돕니다(개발 값은 커밋된 `.env.development`, DB는 PGlite 시드). 시드 유물 300점의 딥줌 타일, 전승 지도(정적 SVG), 사본은 저장소에 들어 있습니다 |
| 인터넷이 끊김 | 빌드할 때도 실행 중에도 localhost 밖으로 요청하지 않습니다. 글꼴(woff2)은 저장소(`apps/<앱>/src/_app/fonts`)에 두고 자체 호스팅합니다. `pnpm check offline`이 바깥 연결을 운영체제 수준에서 막고 두 앱을 빌드해 확인합니다(CI의 `offline` 작업) |
| 관리 화면(공개 API)·DB(Neon)가 끊김 | 공개 사이트가 저장해 둔 사본(`apps/web/src/shared/api/snapshot`)으로 목록·검색(주석에서 맞은 결과의 바로가기 포함)·상세·투어·영어판·RSS를 그대로 보여 주고 "저장해 둔 사본" 안내(`role="status"`)를 띄웁니다. 사본에 없는 유물은 빈 화면 대신 제목·안내와 사본 아카이브로 가는 링크를 보여 줍니다. 공개 사이트만 따로 띄워도(`pnpm --filter @rizer/web dev`) 유물 300점이 모두 보입니다 |
| 운영 DB(Neon)만 끊김 | 관리 화면이 3초 안에 DB에 닿지 못하면 읽기 전용 데모 모드로 엽니다. 전시실 사본과 같은 시드 데이터를 메모리 DB에 넣어 보여 주고 안내(`role="status"`)를 띄웁니다. **게스트로 둘러보기**로 목록·상세·주석을 볼 수 있고, 저장·삭제 단추와 큐레이터 로그인은 꺼진 채 이유를 알립니다. 15초마다 다시 판정해 DB가 돌아오면 원래 화면으로 돌아갑니다 |
| 이미지 저장소(타일 서버·R2·Blob)가 끊김 | 딥줌 뷰어는 미리보기 사진, 그것도 안 되면 흐린 저해상도 이미지(LQIP, 데이터 URI)를 한 장짜리 이미지로 열어 확대·주석·투어를 그대로 씁니다. 카드·첫 화면·관리 화면 목록 사진도 썸네일 → 미리보기 → LQIP 순서로 바꿔 그립니다 |

`apps/web/e2e/offline.spec.ts`가 위 상태마다 전시실 모든 화면(한국어·영어)과 관리 화면 게스트 화면이 내용과 함께 뜨는지, 외부 요청·깨진 사진·axe 위반이 없는지 봅니다.

### 품질 검사

`pnpm check`(`scripts/check.mts`) 하나로 CI와 같은 검사를 로컬에서 돌리고, CI도 작업마다 같은 스크립트의 단계를 부릅니다. 유료 도구는 쓰지 않습니다.

| 단계 | 검사 | 기준 |
| --- | --- | --- |
| `static` | 의존성 취약점, 서식(Prettier), 스타일 린트(Stylelint), 타입 검사, 린트(FSD 경계·jsx-a11y, Steiger) | 오류 0 |
| `unit` | Vitest 단위 + 커버리지(`@vitest/coverage-v8`) | 로직 계층(`shared/lib`·`*/model`·`*/api`·사가) 80% 이상, 전체는 기준을 정한 때의 값 아래로 못 내려감 |
| `storybook` | 두 앱의 모든 스토리 + axe | 접근성 위반이면 실패 |
| `seed` · `offline` · `build` | 합성 딥줌 이미지, 바깥 연결을 막은 채 두 앱 빌드(`scripts/offline-build.mts`), 두 앱 빌드(E2E 값) | 인터넷 없이 빌드 성공 |
| `e2e` | Playwright E2E(오프라인 네 상태 포함), 모든 화면·상태 axe | 실패 0 |
| `perf` | size-limit, Web Vitals(무거운 화면), Lighthouse CI | JS 480 kB·CSS 96 kB, LCP 2.5초·CLS 0.1, 성능 90·접근성 100·권장 95·SEO 90 |
| `visual` | 시각 회귀(주요 화면 데스크톱·모바일, Storybook 스토리) | 기준 이미지(Linux, Playwright Docker)와 같음 |

CI는 작업을 나눠 함께 돌리고 pnpm·Turborepo·Next·Playwright·합성 시드 이미지를 캐시해, 15분 남짓 걸리던 검사를 캐시가 찬 실행 기준 약 6분으로 줄였습니다. 자세한 구성과 기준 이미지 갱신 방법은 [개발 가이드](docs/DEVELOPMENT.md#ci)에 있습니다.

## 프로젝트 구조

```
apps/
├─ web/        공개 사이트 (3001) — styled-components, Redux + saga, 딥줌 뷰어, E2E(e2e/)
└─ admin/      관리 화면·공개 API (3000) — shadcn/ui, Drizzle, Auth.js, 주석 편집기
packages/
├─ domain/     유물·주석(W3C Web Annotation) 스키마, 공개 API 계약, 시드 유물 300점
├─ tiles/      sharp 딥줌 타일 생성과 CLI
├─ storage/    로컬·S3(R2)·Vercel Blob 스토리지
├─ ui/         shadcn/ui 컴포넌트와 테마 (관리 화면)
└─ config/     tsconfig, ESLint(FSD 경계), 보안 헤더
```

## 문서

| 문서                                           | 내용                                                                                     |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [개발 가이드](docs/DEVELOPMENT.md)             | 명령, 환경 변수, 시드 이미지, 테스트, CI, 코드 주석·React 문법 규칙, 알려진 함정         |
| [아키텍처](docs/ARCHITECTURE.md)               | 앱 구성, 데이터 흐름, 딥줌·주석, 상태 관리, 접근성                                       |
| [시퀀스 다이어그램](docs/sequence-diagrams.md) | 조회와 저장 후 갱신, 아카이브 검색, 업로드와 타일 생성, 초안 미리보기, 오프라인 대체, 딥줌 뷰어와 안내 투어, 정적 데모 빌드와 배포 |
| [디자인 시스템](docs/DESIGN_SYSTEM.md)         | 전시실의 토큰·공용 부품, 관리 화면의 shadcn/ui 컴포넌트와 데스크톱 모양 테마             |
| [접근성 점검](docs/accessibility.md)           | KWCAG 2.2 33개 항목별 점검 기록과 한계                                                   |
| [API](docs/API.md)                             | 공개 API·검색·캐시 비우기·초안 미리보기 라우트와 관리 화면의 서버 액션                   |
| [외부 연동](docs/INTEGRATION.md)               | DB·스토리지·로그인·배포처 같은 바깥 서비스와, 없을 때의 동작                             |
| [배포](docs/DEPLOYMENT.md)                     | Cloudflare Pages 정적 데모(전시실·관리 화면·타일), Vercel 서버 모드로 되돌리는 방법       |
| [운영 런북](docs/RUNBOOK.md)                   | 확인할 곳, 심각도, 롤백, 자주 겪는 상황                                                  |
| [기술 결정(ADR-001)](docs/adr/001-admin-owns-data-web-reads-api.md) | 관리 화면이 데이터를 갖고 전시실은 공개 API만 읽는 구성을 고른 까닭 |
| [로드맵](ROADMAP.md) · [보안 정책](SECURITY.md) | 마일스톤과 다음 후보 · 취약점 제보와 비밀값·권한 기준                                    |
| [이미지 출처](docs/credits.md)                 | 유물별 사진 출처와 라이선스                                                              |
| [변경 기록](CHANGELOG.md)                      | 버전별 변경 사항                                                                         |

## 웹 폰트

| 글꼴 | 저작자 | 사용 허락 | 원본 |
|---|---|---|---|
| UnifrakturCook 글꼴 (공개 사이트 제목) | j. 'mach' wust, Peter Wiegel | SIL OFL 1.1 | [Google Fonts](https://fonts.google.com/specimen/UnifrakturCook) |
| Song Myung(송명) 글꼴 (공개 사이트) | The Song Myung Project Authors | SIL OFL 1.1 | [Google Fonts](https://fonts.google.com/specimen/Song+Myung) |
| Nanum Myeongjo(나눔명조) 글꼴 (공개 사이트) | NHN(네이버), 디자인 FONTRIX | SIL OFL 1.1 | [Google Fonts](https://fonts.google.com/specimen/Nanum+Myeongjo) |
| Nanum Gothic Coding(나눔고딕코딩) 글꼴 (공개 사이트) | NHN(네이버), 디자인 산돌커뮤니케이션 | SIL OFL 1.1 | [Google Fonts](https://fonts.google.com/specimen/Nanum+Gothic+Coding) |
| Cormorant Garamond 글꼴 (영어판 해설) | The Cormorant Project Authors(Christian Thalmann) | SIL OFL 1.1 | [Google Fonts](https://fonts.google.com/specimen/Cormorant+Garamond) |
| Sofia Sans 글꼴 (관리 화면 영문·숫자) | The Sofia Sans Project Authors(Ben Nathan) | SIL OFL 1.1 | [Google Fonts](https://fonts.google.com/specimen/Sofia+Sans) |
| Nanum Myeongjo(나눔명조) 글꼴 (관리 화면 한글) | NHN(네이버), 디자인 FONTRIX | SIL OFL 1.1 | [Google Fonts](https://fonts.google.com/specimen/Nanum+Myeongjo) |
| Geist Mono 글꼴 (관리 화면) | The Geist Project Authors(Vercel) | SIL OFL 1.1 | [vercel/geist-font](https://github.com/vercel/geist-font) |
| Pretendard 글꼴 (공유 이미지) | 길형진(orioncactus) | SIL OFL 1.1 | [orioncactus/pretendard](https://github.com/orioncactus/pretendard) |

글꼴 파일은 Google Fonts에서 받은 것(SIL OFL 1.1)을 저장소 `apps/<앱>/src/_app/fonts/<글꼴>/`에 두고 함께 배포하며, 라이선스 전문은 같은 폴더의 `OFL.txt`에 있습니다(`node scripts/fonts.mts --download`로 다시 받음).

## 출처

| 자료 | 저작자 | 사용 허락 | 원본 |
|---|---|---|---|
| 유물 사진 (전설 속 유물과 모습이 닮은 실제 소장품) | 메트로폴리탄 미술관, 클리블랜드 미술관 | CC0 (Open Access) | [The Met Open Access](https://www.metmuseum.org/hubs/open-access) · [Cleveland Open Access](https://www.clevelandart.org/open-access) |
| 블랙레터 R 아이콘 (파비콘·홈 화면 아이콘·로고) | arnikahossain | Flaticon 무료 라이선스(저작자 표기 조건) | [Flaticon "Letter r"](https://www.flaticon.com/free-icon/letter-r_9687622) — [Letter r icons created by arnikahossain - Flaticon](https://www.flaticon.com/free-icons/letter-r) |

유물마다 사진 속 실제 소장품과 등록 번호는 [이미지 출처](docs/credits.md)에 있습니다. 해설·주석과 합성 이미지는 이 프로젝트에서 만들었고, 사이트 바닥글의 '이미지·글꼴 출처' 링크가 이 표로 옵니다.
