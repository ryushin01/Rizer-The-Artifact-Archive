# 외부 연동

없거나 닿지 않아도 화면이 떠야 합니다(`docs/DEVELOPMENT.md`의 오프라인·로컬 실행). 비밀값은 이름만 적습니다.

| 연동                    | 용도                                                         | 설정                                                                 | 없을 때                                                                  |
| ----------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Neon(PostgreSQL)        | 운영 DB(관리 화면). Vercel Marketplace 연동 `rizer-db`        | `DATABASE_URL`                                                       | 개발은 PGlite. 운영 DB에 3초 안에 닿지 못하면 시드 데이터를 읽기 전용 데모 모드로 보임 |
| Vercel Blob             | 큐레이터가 올린 이미지·타일 저장소 `rizer-archive`            | `STORAGE_DRIVER=blob`, `BLOB_READ_WRITE_TOKEN`                       | 개발은 로컬 스토리지(`/files` 라우트)                                    |
| S3 호환(R2)             | 시드 타일을 Blob 밖으로 옮길 때의 저장소(권장)                | `STORAGE_DRIVER=s3`, `S3_*`, `STORAGE_PUBLIC_URL`, `STATIC_TILES_URL` | 시드 타일은 `apps/web/public/tiles`(저장소에 포함)                       |
| NextAuth                | 관리 화면 큐레이터 로그인                                     | `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `CURATOR_PASSWORD`, `SEED_DEMO`   | 게스트로 둘러보기(읽기 전용)                                             |
| 관리 화면 공개 API      | 전시실이 유물을 읽음                                          | `ARCHIVE_API_URL`, `NEXT_PUBLIC_ARCHIVE_API_URL`, `REVALIDATE_SECRET` | 8초 안에 닿지 못하면 `archive-snapshot.json` 사본으로 답하고 `role="status"` 안내 |
| 캐시 갱신               | 관리 화면 저장 → 전시실 캐시 비우기                           | `WEB_URL`, `WEB_REVALIDATE_URL`, `REVALIDATE_SECRET`(두 앱 같은 값)  | 알림이 닿지 않으면 관리 화면이 성공 안내에 "아직 반영되지 않았다"를 덧붙이고, 다음 저장 알림이 오거나 캐시 수명(`cacheLife("days")`)이 지날 때까지 옛 내용 |
| Google Fonts(빌드)      | 글꼴 자료를 `scripts/fonts.mts --download`로 받아 저장소에 둠 | 없음                                                                 | 실행 중에는 쓰지 않음(글꼴은 저장소에 포함, OFL)                         |
| Cloudflare Pages        | 정적 데모 배포(`rizer-web-ryushin01`, `rizer-admin-ryushin01`, `rizer-tiles-ryushin01`) | 각 앱 `scripts/build-static.mts`, `NEXT_PUBLIC_DEMO=1`, `SITE_URL`·`WEB_URL`·`STATIC_TILES_URL` | 저장소 시크릿 `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`(`deploy.yml`, `docs/DEPLOYMENT.md`)              |
| Vercel(서버 모드)       | 2026-12-05까지 두 앱 배포(`rizer-web`, `rizer-admin`). 팀 일시 중지로 쉬는 중 | 프로젝트 환경 변수, `v1.5.8`의 `vercel.json`                        | 되돌리는 방법은 `docs/DEPLOYMENT.md`                                     |
| Sentry·Web Vitals       | 오류·성능 수집(`docs/DEVELOPMENT.md`의 모니터링)              | 해당 문서                                                            | 설정이 없으면 보내지 않음                                                |

## 이미지·딥줌

딥줌은 OpenSeadragon이 DZI 타일을 읽습니다. 시드 타일은 전시실 `/tiles` 정적 파일(정적 데모는 타일 사이트 `rizer-tiles-ryushin01.pages.dev`), 새 이미지는 스토리지입니다. 이미지는 DB에 스토리지 키로 저장하고 공개 API가 응답할 때 공개 주소로 바꿉니다(`docs/ARCHITECTURE.md`). 사진은 CC0 소장품만 쓰고 출처를 `source`에 밝힙니다(`docs/credits.md`).
