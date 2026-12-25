# API

관리 화면(`apps/admin`)이 공개 API를 내보내고, 전시실(`apps/web`)은 서버에서 이를 읽습니다. 계약 타입은 `packages/domain`의 `api.ts`입니다. 구성 배경은 `docs/ARCHITECTURE.md`, 보안은 `SECURITY.md` 참고.

## 관리 화면(`apps/admin`)

| 경로                                     | 메서드      | 인증                                   | 내용                                                                                                   |
| ---------------------------------------- | ----------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `/api/public/artifacts`                  | GET·OPTIONS | 없음(IP마다 분당 120번, 429 + `Retry-After`) | 공개된 유물 목록(해설·출처를 뺀 요약). 조건은 `q`(이름·해설·주석), `gallery`, `kind`, `era`(처음 기록된 시대: `ancient` 기원전, `classical` 1\~1000년, `medieval` 1001\~1500년, `modern` 1501년 이후, 1.9.0), `sort`, `locale`이고 잘못된 값은 그 조건만 버림. `limit`·`offset`으로 나눠 받음. 응답은 `cache-control: no-store` |
| `/api/public/artifacts/[slug]`           | GET·OPTIONS | 없음(같은 제한)                        | 유물 하나(해설·주석). `locale`로 언어. `?preview=1`은 공개 사이트 서버(Bearer 비밀값)만, 비공개 유물도 돌려줌. 없으면 404 |
| `/api/artifacts/[id]/image`              | POST        | 큐레이터 로그인(`getEditor()`, 없으면 403) | 유물 이미지 업로드. 80 MB까지(413), 형식 검사, 타일로 잘라 스토리지에 저장. 최대 실행 300초             |
| `/api/artifacts/[id]/preview`            | GET         | 로그인한 사용자                        | 10분짜리 서명을 만들어 전시실 `/api/preview`로 307 이동(없는 유물 404, `REVALIDATE_SECRET`이 없으면 503) |
| `/files/[...key]`                        | GET         | 없음                                   | 로컬 스토리지 파일 내보내기(개발·E2E). 운영(R2·Blob)은 공개 도메인이 직접 내보내므로 404                |
| `/api/auth/[...nextauth]`                | GET·POST    | —                                      | NextAuth 로그인                                                                                        |

## 전시실(`apps/web`)

| 경로                    | 메서드 | 인증                                  | 내용                                                                                                   |
| ----------------------- | ------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `/api/search`           | GET    | 없음(IP마다 같은 한도)                | 아카이브 검색. 같은 캐시(`'use cache'`)를 거쳐 공개 API를 읽음. 관리 화면에 닿지 못하면 사본으로 답하고 `x-archive-snapshot: 1` |
| `/api/revalidate`       | POST   | Bearer 비밀값(`REVALIDATE_SECRET`, 틀리면 401) | 관리 화면이 저장한 뒤 호출해 캐시 태그를 비움. 본문 `{ "slugs": ["excalibur"] }`(목록이 아니면 400)   |
| `/api/preview`          | GET    | 서명(`slug`, `exp`, `sig`, 틀리거나 만료면 401) | 초안 미리보기 시작: 초안 모드 쿠키를 켜고 유물 화면으로 307 이동                             |
| `/api/preview/exit`     | POST   | 없음(폼)                              | 초안 미리보기 끝: 쿠키를 끄고 `next`(같은 사이트 안의 경로만)로 303 이동                               |
| `/feed.xml`             | GET    | 없음                                  | RSS 2.0(한국어, 유물 소식 30건 + 변경 기록, 최대 50건)                                                 |
| `/sitemap.xml`, `/robots.txt` | GET | 없음                                 | 사이트맵(한국어·영어 화면, hreflang)과 로봇 규칙(`/api/` 제외)                                         |
| `/artifacts/[slug]/opengraph-image` | GET | 없음                          | 유물별 공유 이미지(PNG 1200×630, 영어판은 `/en/…`)                                                      |

정적 데모(운영 중인 Cloudflare Pages)에는 서버가 없어 `/api/*` 라우트가 없습니다. 검색은 브라우저가 사본에서 찾고(`shared/api/search.demo.ts`), 피드·사이트맵·공유 이미지는 빌드 때 파일로 만듭니다. 관리 화면의 `/api/*`·`/files/*`도 서버 모드에만 있습니다(파일 이름 `route.server.ts`).

## 서버 액션(관리 화면)

유물 편집과 주석 편집은 서버 액션(`src/_pages/*/api/`)이며 `server-only` 코드(`src/server`)를 거칩니다. 로그인은 서버 액션이 아니라 NextAuth(`/api/auth`)입니다. 게스트 계정과 읽기 전용 데모 모드(운영 DB 끊김)에서는 모든 액션이 안내 문구로 거절됩니다(`getEditor()`).

| 액션                     | 파일                                  | 내용                                                                                      |
| ------------------------ | ------------------------------------- | ----------------------------------------------------------------------------------------- |
| `saveArtifactAction`     | `artifact-editor/api/actions.ts`      | 유물 만들기·고치기. 고칠 때는 폼이 읽은 내용 버전(`expectedVersion`)이 같아야 저장(낙관적 잠금) |
| `setStatusAction`        | 같은 파일                             | 공개·비공개 전환(이미지가 없으면 공개 거절)                                               |
| `deleteArtifactAction`   | 같은 파일                             | 삭제(원본·타일·주석 포함)                                                                 |
| `requestUploadAction`    | `artifact-editor/api/upload-actions.ts` | 업로드 방법 정하기: 서명된 주소(R2·Blob) 또는 로컬 업로드 라우트. 형식·크기 확인           |
| `processUploadAction`    | 같은 파일                             | 서명된 주소로 올린 원본을 타일로 자르기(받아 온 실제 크기가 80 MB를 넘으면 거절)                                                |
| `saveAnnotationsAction`  | `annotation-editor/api/actions.ts`    | 주석 목록 통째로 저장. 편집기가 읽은 주석 버전이 같아야 저장하고 새 버전을 돌려줌         |

저장·공개 전환·주석 저장·업로드는 끝에 전시실 `/api/revalidate`를 부릅니다(`src/server/revalidate.ts`의 `notifyWeb`, 4초·다시 시도 없음). 알리지 못해도 액션은 성공이고, 성공 안내 뒤에 "공개 사이트에는 아직 반영되지 않았습니다."가 붙습니다(만들기·삭제는 바로 화면을 옮겨 로그만).

정적 데모는 같은 이름의 `*.demo.ts`가 게스트와 같은 거절 안내로 답합니다.

## 오류 형식

JSON `{ "message": "한국어 메시지" }`와 HTTP 상태(400 잘못된 본문, 401 비밀값·서명 틀림, 403 읽기 전용, 404 없음, 413 용량, 415 형식, 422 읽을 수 없는 이미지, 429 요청 제한, 503 설정 없음)입니다. 초안 미리보기의 오류는 글자(`text/plain`)로 답합니다.
