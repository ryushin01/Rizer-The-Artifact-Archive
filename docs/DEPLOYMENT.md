# 배포

2026-12-06부터 공개 데모는 **Cloudflare Pages의 정적 사이트 셋**으로 운영합니다. Vercel 팀이 무료 사용량(Fluid Active CPU) 초과로 2027-01-05까지 일시 중지되어(모든 주소 402) 옮겼습니다. 서버 코드(관리 화면의 DB·NextAuth·공개 API, 공개 사이트의 캐시 비우기·초안 미리보기)는 그대로 두었고, `NEXT_PUBLIC_DEMO=1`로 빌드할 때만 서버 없이 정적으로 내보냅니다. Vercel로 되돌리는 방법은 아래 [되돌리는 방법](#되돌리는-방법vercel-서버-모드)에 있습니다.

| 구성                 | 서비스                                         | 주소                                                                 |
| -------------------- | ---------------------------------------------- | -------------------------------------------------------------------- |
| 공개 사이트(전시실)  | Cloudflare Pages `rizer-web-ryushin01`         | https://rizer-web-ryushin01.pages.dev (Storybook `/storybook/`)      |
| 관리 화면            | Cloudflare Pages `rizer-admin-ryushin01`       | https://rizer-admin-ryushin01.pages.dev/login (**게스트로 둘러보기**) |
| 시드 유물의 딥줌 타일 | Cloudflare Pages `rizer-tiles-ryushin01`       | https://rizer-tiles-ryushin01.pages.dev/tiles/… (1년 캐시, CORS 허용)  |

## 정적 데모가 하는 일

Workers 무료 요금제(요청당 CPU 10ms)로는 서버를 옮길 수 없어 정적 데모로 바꿨습니다. 관리 화면은 서버에서 PGlite를 여는 데만(`PGlite.create`와 쿼리 한 번) CPU가 약 2.6초 들고, 공개 사이트의 서버 렌더링(styled-components·딥줌 화면)도 요청당 10ms 안에 들지 않습니다. 정적 사이트는 요청마다 서버 CPU를 쓰지 않습니다.

- **공개 사이트**(`apps/web`): 빌드 때 저장해 둔 사본(`src/shared/api/snapshot/archive-snapshot.json`, 시드 300점·한국어·영어)으로 모든 화면(첫 화면·아카이브·유물 600쪽·없는 주소)과 사이트맵·robots·RSS 피드·유물별 공유 이미지를 파일로 만듭니다. 아카이브의 검색·필터는 브라우저가 사본을 처음 검색할 때 받아 서버 모드의 사본 검색과 같은 규칙으로 찾습니다(`search.demo.ts`). 주소의 검색 조건(`?q=…`)도 브라우저가 적용합니다.
- **관리 화면**(`apps/admin`): 빌드 때 메모리 PGlite에 시드를 넣고(`db/server.demo.ts`) 대시보드·목록·편집·주석 화면을 게스트가 보는 대로 그립니다. 로그인은 이 브라우저 안의 게스트 세션(localStorage, `shared/auth/client.demo.ts`)이고 공개된 게스트 계정만 들어옵니다. 세션이 없으면 콘솔 화면이 로그인 화면으로 보냅니다. 저장·삭제·업로드·공개 전환은 서버 모드의 게스트처럼 거절 안내만 냅니다(`*/api/*.demo.ts`). 목록의 검색·전시실·상태·쪽은 브라우저가 주소 쿼리로 고릅니다(해설·주석 검색은 시드를 그때 받음).
- **시드 타일**: 19,423개라 Pages의 사이트당 파일 수 한도(2만 개)에 공개 사이트와 함께 들어가지 않아 타일 전용 사이트에 둡니다. 두 앱은 빌드 때 `STATIC_TILES_URL`로 이 주소를 넣습니다(관리 화면의 시드 이미지 주소, 공개 사이트 사본의 `/tiles/…` 주소, 두 앱 CSP의 이미지·연결 허용 목록).
- 서버 전용 라우트는 `route.server.ts`로 이름을 바꿔 서버 모드에서만 라우트가 됩니다(`next.config.ts`의 `pageExtensions`). 서버 전용 모듈은 같은 이름의 `*.demo.ts(x)`가 데모 빌드에서 먼저 골라집니다(`turbopack.resolveExtensions`). 데모 빌드는 Cache Components를 끕니다(정적 내보내기의 GET 라우트에 필요한 설정과 함께 쓸 수 없음).
- 보안 헤더는 서버 모드의 `headers()`와 같은 값을 빌드 스크립트가 `out/_headers`에 씁니다(Storybook만 같은 출처 프레임 허용, 공유 이미지·피드의 Content-Type).
- 데모에서는 Neon·Vercel Blob·비밀값을 쓰지 않습니다. 실제 DB 접속 정보나 비밀값은 어디에도 넣지 않습니다.

## 배포 명령

`main`에 푸시(병합)되면 `.github/workflows/deploy.yml`이 공개 사이트와 관리 화면을 올립니다(아래 `deploy:static` 두 줄). 저장소 시크릿 `CLOUDFLARE_API_TOKEN`(Pages 편집 권한)·`CLOUDFLARE_ACCOUNT_ID`를 쓰고, 없으면 무엇이 없는지 알리고 실패합니다. GitHub `production` 환경은 `main`에서만 쓸 수 있습니다. 손으로 실행(`workflow_dispatch`)해도 `main`에서만 배포하고(다른 브랜치를 고르면 작업을 건너뜀), 올린 뒤 전시실·관리 화면 주소가 뜨는지 확인해 실패하면 작업이 실패합니다. 타일 사이트와 손 배포는 `main`을 받은 이 Mac에서 올립니다(`wrangler login`된 계정, wrangler 4.161.0).

```bash
pnpm --filter @rizer/web deploy:tiles     # 시드 타일이 바뀌었을 때만(약 1만 9천 개, 처음 한 번)
pnpm --filter @rizer/web deploy:static    # 공개 사이트: Storybook → 정적 내보내기 → out/_headers → Pages
pnpm --filter @rizer/admin deploy:static  # 관리 화면: 정적 내보내기 → out/_headers → Pages
```

- 올리지 않고 만들기만: `pnpm --filter @rizer/web build:static`, `pnpm --filter @rizer/admin build:static`(결과는 각 앱의 `out/`, 타일은 `apps/web/.tiles-out/`).
- 주소를 바꾸려면 `SITE_URL`(공개 사이트), `WEB_URL`(관리 화면의 "공개 사이트" 링크), `STATIC_TILES_URL`(타일 사이트)을 함께 넘깁니다. 기본값은 위 운영 주소입니다.
- Pages 프로젝트는 Cloudflare API로 만들었습니다(`POST /accounts/<계정>/pages/projects`, `production_branch: main`). `wrangler pages project create`는 쓰지 않습니다.
- 배포 뒤 확인: 세 주소의 첫 화면·`/artifacts`·유물 하나·`/en`·`/storybook/`·관리 화면 `/login`·`/artifacts`가 200이고 `content-security-policy`가 붙는지, 유물 화면의 타일이 `rizer-tiles-ryushin01.pages.dev/tiles/…`에서 오는지 봅니다.

## 이전 배포로 되돌리기

배포 뒤 문제가 생기면 고치기보다 먼저 이전 배포로 돌립니다. 사이트마다 Pages 프로젝트가 따로라 문제가 있는 곳만 돌립니다.

1. Cloudflare 대시보드 **Workers & Pages → 프로젝트(`rizer-web-ryushin01` 등) → Deployments**를 엽니다.
2. **All deployments** 목록에서 정상이던 운영 배포의 점 세 개 메뉴 → **Rollback to this deployment**를 누르고 확인합니다(미리보기 배포로는 돌아갈 수 없음).
3. 위 [배포 명령](#배포-명령)의 "배포 뒤 확인"대로 주소를 봅니다.
4. 바로 이어서 문제 커밋을 `git revert`한 PR을 병합합니다. `main`에 문제 코드가 남아 있으면 다음 병합 때 다시 배포됩니다.

배포 목록은 `pnpm dlx wrangler@4.161.0 pages deployment list --project-name <프로젝트>`로도 봅니다.

## DB 변경 승인과 마이그레이션

### 배포 전 승인

서버·DB(drizzle 스키마 `apps/admin/src/db`, 마이그레이션 `apps/admin/src/db/migrations`)를 바꾸는 PR은 배포 전 대표(유신) 승인 대상입니다. `main`에 병합하면 바로 배포되므로 **승인 전에는 병합하지 않습니다.** PR 본문에 바꾸는 테이블·열, 언제 적용되는지, 되돌리는 방법을 적습니다. 다음 일도 하기 전에 승인을 받습니다.

- 운영 DB(Neon `rizer-db`)에 직접 닿는 일: 운영 `DATABASE_URL`로 관리 화면 띄우기(여는 순간 마이그레이션이 적용됨), Neon 복원·브랜치 바꾸기
- 테이블·열 삭제, 형식 바꾸기, 기존 값을 고치는 SQL처럼 데이터가 없어질 수 있는 마이그레이션

### 만들기와 적용

| 단계 | 명령·동작 | 자동/손 |
|---|---|---|
| 만들기 | `apps/admin/src/db/schema.ts`를 고친 뒤 `pnpm --filter @rizer/admin db:generate`, 결과를 커밋 | 손 |
| 지금 운영(정적 데모) | 운영 서버 DB가 없음. 빌드할 때 메모리 DB에 적용하고 시드를 넣어 화면을 만듦(`apps/admin/src/db/server.demo.ts`). 방문자 쪽에는 DB가 없음 | 자동(배포 빌드 중) |
| 서버 모드(되돌렸을 때) | 관리 화면이 DB를 열 때 적용(`apps/admin/src/db/index.ts`). 따로 돌리는 적용 명령은 없음 | 자동(배포 뒤 첫 요청) |

적용 전 확인:

1. 만들어진 SQL을 직접 읽어 `drop`·형식 변경·기존 값 변경이 있는지 봅니다.
2. `pnpm --filter @rizer/admin test`(새 메모리 DB에 처음부터 모두 적용)와 `pnpm --filter @rizer/admin build:static`(정적 데모 빌드)이 되는지 봅니다.
3. 이전 코드도 새 스키마에서 도는지 봅니다(열은 먼저 더하고, 안 쓰게 된 열은 다음 판에서 지움). 그래야 이전 배포로 돌릴 수 있습니다.
4. 서버 모드면 Neon에서 되돌아갈 시점을 정해 둡니다(지금 요금제의 복원 가능 기간은 확인 안 됨).

### 마이그레이션 되돌리기

되돌리는(down) 마이그레이션은 없습니다. **앞으로 고칩니다.**

1. 화면이 깨졌으면 먼저 [이전 배포로 돌립니다](#이전-배포로-되돌리기). 정적 데모는 이것으로 스키마까지 함께 돌아갑니다(빌드 때 만든 화면이라서). 서버 모드의 Neon 스키마는 그대로 남습니다.
2. 이미 적용된 파일은 고치거나 지우지 않고, 바로잡는 새 마이그레이션을 만들어 승인받고 배포합니다.
3. 서버 모드에서 데이터가 없어졌으면 Neon의 과거 시점 복원을 씁니다. 대표 승인 뒤에 하고, 이 저장소에는 DB 백업 스크립트가 없습니다.

## 되돌리는 방법(Vercel 서버 모드)

Vercel 팀이 다시 열리면(2027-01-05 이후) 서버 모드로 되돌릴 수 있습니다. 서버 코드는 그대로 남아 있고, `NEXT_PUBLIC_DEMO`를 넣지 않으면 지금까지처럼 빌드됩니다(CI의 빌드·E2E도 서버 모드로 돕니다).

1. 마지막으로 Vercel에서 운영한 판은 태그 `v1.5.8`입니다. 그 판의 `apps/web/vercel.json`, `apps/admin/vercel.json`을 되살립니다(`git checkout v1.5.8 -- apps/web/vercel.json apps/admin/vercel.json`, `main`만 배포·관리 화면 리전 `iad1`).
2. Vercel 프로젝트 `rizer-web`·`rizer-admin`의 환경 변수(아래 표)는 지우지 않았으므로 그대로 씁니다. `NEXT_PUBLIC_DEMO`는 넣지 않습니다.
3. 주소를 Vercel로 돌리면 문서·README의 주소와 `SITE_URL`·`WEB_URL`을 함께 바꾸고, 아래 "공개 사이트 주소를 바꿀 때" 순서를 따릅니다. 시드 타일을 다시 공개 사이트에서 내려면 `STATIC_TILES_URL`을 비웁니다.
4. `main`에 병합하면 Git 연동으로 두 프로젝트가 다시 배포됩니다(PR 미리보기는 꺼져 있음).

## 서버 모드(Vercel, 2026-12-05까지의 운영)

| 구성                     | 서비스                                                          | 비고                                                                                                                                                     |
| ------------------------ | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 관리 화면 + 공개 API     | Vercel 프로젝트 `rizer-admin` (Root Directory `apps/admin`)     | 옛 주소 `rizer-admin-ryushin01.vercel.app`                                                                                                               |
| 공개 사이트              | Vercel 프로젝트 `rizer-web` (Root Directory `apps/web`)         | 옛 주소 `rizer-ryushin01.vercel.app`                                                                                                                     |
| DB                       | Neon PostgreSQL `rizer-db` (Vercel Marketplace, iad1)           | `DATABASE_URL`(pooled)을 쓴다. 관리 화면 함수도 같은 리전(`vercel.json`의 `regions: ["iad1"]`)에서 돌게 해 쿼리마다 태평양을 건너지 않게 한다            |
| 시드 유물의 타일         | 공개 사이트의 정적 파일 `apps/web/public/tiles` (저장소에 포함) | Vercel CDN이 1년 캐시                                                                                                                                    |
| 큐레이터가 올리는 이미지 | Vercel Blob 스토어 `rizer-archive` (공개)                       | 원본은 브라우저가 서명된 주소로 바로 올린다                                                                                                              |

**공개 사이트 주소를 바꿀 때:** 관리 화면의 `WEB_URL`이 시드 타일 주소와 CSP를 만들기 때문에 순서를 지킵니다.

1. 새 도메인을 추가한다(이동 없이).
2. `SITE_URL`(공개 사이트), `WEB_URL`·`WEB_REVALIDATE_URL`(관리 화면)을 바꾼다.
3. 공개 사이트, 관리 화면 순으로 다시 배포한다. 관리 화면 배포부터 옛 주소 이동 전까지는 옛 주소의 CSP가 새 주소의 타일을 막으므로 이 사이를 짧게 둔다. 끊김을 없애려면 먼저 공개 사이트 CSP에 새 주소를 허용해 배포해 둔다.
4. 새 주소에서 유물 화면을 열어 타일이 기대한 주소로 오는지 확인한다. 공개 사이트가 타일을 제공하면 새 주소, `STATIC_TILES_URL`을 지정했으면 그 주소다. 옛 주소가 남아 있으면 관리 화면에서 아무 유물이나 저장해 캐시 태그를 비우고, 저장 알림이 성공했는지와 타일 주소를 다시 확인한다.
5. 옛 도메인을 새 주소로 308 이동시킨다. 그 전에 열어 둔 공개 사이트·주석 편집기 탭은 옛 CSP를 들고 있으므로 편집 중인 내용을 저장하고 새로고침한다.

환경 변수만 먼저 바꿔 두지 않습니다. 다른 변경이 배포될 때 함께 적용되어 옛 주소의 딥줌이 깨집니다.

## 시드 타일을 Blob에 두지 않는 이유

Vercel Blob Hobby는 업로드·목록 같은 **고급 작업이 월 2,000회**이고, 넘으면 30일 동안 Blob을 쓸 수 없습니다. 시드 타일은 1만 9천여 개라 한 번 올리는 것만으로 한도를 넘습니다. 그래서 시드 타일은 저장소에 넣어 공개 사이트가 정적 파일로 내보내고, Blob은 새로 올리는 이미지에만 씁니다.

- 4000px 이미지 한 장을 올리면 타일이 300개 안팎이라 고급 작업 300회쯤을 씁니다. 한 달에 몇 장 정도로 쓴다.
- 시드 이미지를 바꾸면 `pnpm seed:images` → `pnpm --filter @rizer/admin export:seed-tiles`로 `apps/web/public/tiles`와 `apps/admin/src/db/seed-images.json`을 다시 만들어 커밋한다.
- 관리 화면은 `tiles/`로 시작하는 키를 `STATIC_TILES_URL`(기본 `WEB_URL`)로, 나머지 키를 스토리지 공개 주소로 바꾼다(`apps/admin/src/server/storage.ts`).
- 전송 요금이 없는 저장소가 필요해지면 Cloudflare R2(`STORAGE_DRIVER=s3`)로 바꿀 수 있다. 드라이버는 이미 있다.

### 타일을 저장소 밖으로 옮길 때

2026-11-20 기준 시드 타일은 300점, 19,423개, 파일 크기 합계 286MB다(1.2.0에서 유물 100점, 5,166개, 114MB를 더함). GitHub 권장 한도(1GB) 안이라 아직 저장소에 두지만, 파일 수가 Vercel CLI 배포 한도(1만 5천 개)를 넘었고 크기도 수백 MB에 이르렀다. 유물을 더 늘리기 전에 아래 순서로 R2에 옮기기를 권한다.

- Vercel의 파일 수 한도(1만 5천 개)와 Hobby 업로드 한도(100MB)는 CLI로 소스를 올리는 배포에 걸린다. 이 저장소는 Git 연동으로 배포하고 빌드 결과의 정적 파일 수에는 상한이 없다. CLI로 직접 배포하면 이 한도에 걸리므로 그때는 타일을 먼저 옮긴다.

- Git LFS는 쓰지 않는다. 무료 대역폭이 월 1GB라 Vercel이 빌드할 때마다 받으면 금방 넘는다.
- Cloudflare R2(무료 10GB, 쓰기 월 100만 회, 전송 무료)에 `tiles/` 폴더를 그대로 올리고 공개 주소를 연 뒤, 관리 화면의 `STATIC_TILES_URL`만 그 주소로 바꾸면 된다. 키(`tiles/…`)는 그대로라 DB와 코드는 고치지 않는다.
- 공개 사이트에도 같은 `STATIC_TILES_URL`을 넣으면 CSP의 이미지·연결 허용 목록에 들어간다. 그다음 `apps/web/public/tiles`를 지운다.

## 환경 변수

### rizer-admin

| 변수                                                 | 값                                                              |
| ---------------------------------------------------- | --------------------------------------------------------------- |
| `DATABASE_URL`                                       | Neon 연결 시 자동                                               |
| `NEXTAUTH_URL`, `NEXTAUTH_SECRET`                    | `https://rizer-admin-ryushin01.vercel.app`, 임의 문자열         |
| `SEED_DEMO`, `CURATOR_PASSWORD`                      | `1`, 큐레이터 비밀번호                                          |
| `STORAGE_DRIVER`, `BLOB_READ_WRITE_TOKEN`            | `blob`, Blob 스토어 연결 시 자동                                |
| `WEB_URL`, `WEB_REVALIDATE_URL`, `REVALIDATE_SECRET` | 공개 사이트 주소(초안 미리보기 링크도 이 주소), `…/api/revalidate`, 공개 사이트와 같은 비밀값 |

### rizer-web

| 변수                                             | 값                                                                                                |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `ARCHIVE_API_URL`, `NEXT_PUBLIC_ARCHIVE_API_URL` | `https://rizer-admin-ryushin01.vercel.app` (`NEXT_PUBLIC_`은 빌드 때 들어가므로 바꾸면 다시 배포) |
| `SITE_URL`                                       | `https://rizer-ryushin01.vercel.app`                                                          |
| `STORAGE_DRIVER`                                 | `blob` (CSP에 Blob 공개 도메인을 넣는다)                                                          |
| `REVALIDATE_SECRET`                              | 관리 화면과 같은 값. 캐시 비우기, 공개 API를 서버끼리 읽을 때(요청 제한 제외), 초안 미리보기 서명에 함께 쓴다 |

## 처음 설정할 때 한 일

```bash
vercel api /v11/projects -X POST --input -   # 프로젝트 둘(rootDirectory, GitHub 저장소 연결)
vercel link --project rizer-admin
vercel blob create-store rizer-archive --access public --yes   # rizer-admin에 BLOB_READ_WRITE_TOKEN 연결
vercel integration add neon --name rizer-db --meta region=iad1 --meta auth=false   # 약관 동의는 브라우저에서
vercel api "/v10/projects/<프로젝트>/env?upsert=true" -X POST --input -   # 환경 변수
```

## 배포 순서와 확인

1. 공개 사이트는 관리 화면 API가 꺼져 있어도 빌드된다. 데이터는 요청 때 읽고, 관리 화면이 저장하면 `/api/revalidate`로 캐시를 비운다.
2. 관리 화면에 큐레이터로 들어가 유물 하나를 고치고 저장한 뒤, 공개 사이트의 그 유물 화면을 새로고침하면 바로 바뀌어 있어야 한다.
3. 타일 요청이 공개 사이트의 `/tiles/…`(시드, `STATIC_TILES_URL`을 정했으면 그 주소)로 가고 `Cache-Control: immutable`인지 확인한다.

## 디자인 시스템(Storybook)

공개 사이트의 `pnpm build`는 Storybook을 먼저 `apps/web/public/storybook`에 빌드한 뒤 사이트를 빌드합니다. 그래서 같은 주소의 `/storybook`에 함께 배포되고 바닥글의 **디자인 시스템(Storybook)** 링크로 들어갑니다.

- `/storybook`은 정적 파일 폴더라 서버 모드는 `/storybook/index.html`로 보냅니다(`next.config.ts`의 `redirects`). Cloudflare Pages는 `/storybook`을 `/storybook/`로 보내 `index.html`을 냅니다.
- `/storybook/` 아래만 미리보기 iframe을 위해 `X-Frame-Options: SAMEORIGIN`, `frame-ancestors 'self'`를 씁니다(글꼴은 Storybook도 사이트가 함께 내보낸 파일을 써서 바깥 글꼴 서버를 허용하지 않습니다). 사이트의 나머지 헤더는 그대로입니다.
- `pnpm --filter @rizer/web build-storybook`(앱 빌드가 먼저 부르는 스크립트)으로 빌드할 때는 `public`(딥줌 타일 약 95MB)을 복사하지 않습니다. 같은 주소에서 열리므로 타일은 사이트의 것을 씁니다.
- Paseo처럼 프로젝트 아이콘을 자동으로 찾는 도구는 `src/`를 보지 않고 각 앱의 `public/`을 하위 폴더까지 뒤지므로, `apps/web/public/` 바로 아래에 아이콘이 없으면 `apps/web/public/storybook/favicon.svg`(Storybook 로고)를 고를 수 있습니다(이름순으로 앞선 두 앱의 `brand/logo.png` 덕분에 피해 왔지만, 이 파일 이름이나 형식이 바뀌면 바로 드러남). 그래서 `apps/web/public/` 바로 아래에 사이트 아이콘(`apps/web/src/app/icon.png`)과 같은 `favicon.png`를 둡니다(사이트는 쓰지 않음). 아이콘을 바꾸면 함께 복사하고, `apps/web/src/app/public-favicon.test.ts`가 두 파일이 같은지 확인합니다.

## PR 미리보기 배포

미리보기 배포는 하지 않습니다. PR에서는 CI 검사만 돌고, `main`에 병합되면 `.github/workflows/deploy.yml`이 운영에 올립니다(위 [배포 명령](#배포-명령)). 서버 모드(Vercel)에서는 하루 배포 한도를 아끼려고 `vercel.json`의 `git.deploymentEnabled`로 `main`만 배포했습니다.
