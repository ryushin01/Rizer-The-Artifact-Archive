# 운영 런북

## 확인할 곳

- 전시실 https://rizer-web-ryushin01.pages.dev · 관리 화면 https://rizer-admin-ryushin01.pages.dev/login (**게스트로 둘러보기**) · Storybook https://rizer-web-ryushin01.pages.dev/storybook/ · 시드 타일 https://rizer-tiles-ryushin01.pages.dev (루트는 404가 정상, 타일 파일로 확인: 예 `/tiles/art_excalibur/v20261107100227/image.dzi`)
- 배포: Cloudflare Pages `rizer-web-ryushin01`·`rizer-admin-ryushin01`·`rizer-tiles-ryushin01`(정적 데모, 서버 함수 없음). 자동 배포는 `gh run list -w deploy.yml`(시크릿이 없으면 경고와 함께 건너뜀, 올린 뒤 주소 확인이 실패하면 작업 실패), 배포 목록은 Cloudflare 대시보드 또는 `wrangler pages deployment list --project-name <이름>`
- 서버 모드(2026-12-05까지, Vercel 팀 일시 중지로 쉬는 중): Vercel `rizer-web`·`rizer-admin`, DB Neon `rizer-db`, 업로드 이미지 Vercel Blob `rizer-archive`
- 오류 수집: `docs/DEVELOPMENT.md`의 모니터링 설정이 있는 배포만

## 심각도

| 등급  | 정의                                        | 목표        | 예시                                            |
| ----- | ------------------------------------------- | ----------- | ----------------------------------------------- |
| SEV-1 | 전시실이나 관리 화면이 열리지 않음          | 즉시        | 배포 뒤 5xx·빈 화면, 마이그레이션 실패          |
| SEV-2 | 주요 기능 일부 오류, 우회 가능              | 1시간       | 유물 목록 오류, 딥줌 타일 404, 저장 후 반영 안 됨 |
| SEV-3 | 사소한 화면 깨짐                            | 다음 릴리스 | 특정 화면 너비의 정렬 어긋남                    |

## 대응 절차

1. 전시실·관리 화면·Storybook 주소와 타일 파일(위 예)이 200인지, 최근 배포 시각과 발생 시각이 맞는지 확인
2. 배포 직후 문제면 수정보다 롤백이 먼저입니다: Cloudflare Pages의 배포 목록에서 직전 정상 배포로 **Rollback to this deployment**합니다([순서](DEPLOYMENT.md#이전-배포로-되돌리기))(서버 모드는 Vercel Deployments의 **Instant Rollback**). 코드는 `git revert` PR로 되돌립니다(`main`에 직접 푸시하지 않음)
3. 마이그레이션은 관리 화면이 DB를 열 때 자동 적용되어 운영 Neon에도 바로 반영됩니다. 문제가 되면 적용된 마이그레이션을 고치지 말고 새 마이그레이션으로 바로잡습니다([되돌리기](DEPLOYMENT.md#마이그레이션-되돌리기))
4. 로컬에서 재현합니다(`.env` 없이 PGlite). 고치기 전에 실패하는 테스트를 넣습니다

## 자주 겪는 상황

- **전시실에 "사본" 안내(`role="status"`)가 보임**: 공개 API(`ARCHIVE_API_URL`)에 8초 안에 닿지 못해 `archive-snapshot.json`으로 답하는 중입니다. 관리 화면 상태와 주소·환경 변수를 확인합니다
- **관리 화면이 읽기 전용 데모 모드**: 운영 DB(Neon)에 3초 안에 닿지 못해 시드 데이터를 보여 주는 중입니다. Neon 상태와 `DATABASE_URL`을 확인합니다
- **저장했는데 전시실에 반영 안 됨**: 관리 화면이 전시실 `/api/revalidate`를 부르지 못한 경우입니다(이때 저장 안내 뒤에 "공개 사이트에는 아직 반영되지 않았습니다."가 붙고 서버 로그에 `[revalidate]` 줄이 남음). 다시 저장하면 다시 알립니다. 두 프로젝트의 `REVALIDATE_SECRET`이 같은지, `WEB_REVALIDATE_URL`이 맞는지 확인합니다
- **딥줌 타일이 안 뜸**: 시드 타일은 전시실 `/tiles`, 새 이미지는 스토리지입니다. `STORAGE_DRIVER`와 `STORAGE_PUBLIC_URL`(또는 Blob 공개 도메인이 CSP에 들어 있는지)을 확인합니다. Blob의 고급 작업 월 2,000회 한도 때문에 시드 타일은 Blob에 두지 않습니다(`docs/DEPLOYMENT.md`)
- **429 응답**: 공개 API가 IP마다 분당 120번 한도를 넘은 경우입니다. `Retry-After`만큼 기다립니다
- **초안 미리보기 링크가 503**: `REVALIDATE_SECRET`이 설정되지 않은 경우입니다
- **공개 사이트 주소를 바꿀 때**: 환경 변수만 먼저 바꾸지 말고 `docs/DEPLOYMENT.md`의 순서를 따릅니다
- **정적 데모에서 관리 화면이 로그인 화면으로만 감**: 브라우저 저장소(localStorage)를 막으면 탭을 옮길 때 게스트 세션이 이어지지 않습니다. 같은 탭에서 다시 **게스트로 둘러보기**를 누릅니다
- **정적 데모의 타일이 안 뜸**: 두 앱은 빌드 때 넣은 `STATIC_TILES_URL`(타일 사이트)에서 타일을 읽습니다. 타일 사이트의 타일 파일(위 예)이 200인지(사이트 루트는 404), 시드 타일을 바꿨다면 `pnpm --filter @rizer/web deploy:tiles`를 먼저 돌렸는지 확인합니다
- **Vercel 배포 한도(하루 100회, 계정 전체)·사용량 초과**: 서버 모드에만 해당합니다. 2026-12-06 Fluid Active CPU 초과로 팀이 일시 중지되어 정적 데모로 옮겼습니다
- **시각 회귀 실패**: 기준 이미지는 Linux 기준이며 CI의 `update-visual` 수동 실행 결과물로 다시 만듭니다

## 사후 분석

SEV-1·2는 복구 뒤 48시간 안에 발생·복구 시각, 근본 원인, 재발 방지(테스트·린트·CI 보강)를 PR 본문과 `CHANGELOG.md`에 남깁니다.
