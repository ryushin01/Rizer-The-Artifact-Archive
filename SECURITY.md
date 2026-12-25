# 보안 정책

## 취약점 제보

공개 이슈나 PR에 취약점 내용을 적지 말고, 저장소의 **Security 탭 → Report a vulnerability**(GitHub 비공개 취약점 신고)로 알려 주세요.

- 포함할 내용: 전시실(`apps/web`)·관리 화면(`apps/admin`) 중 어디인지, 경로, 재현 단계, 예상 영향
- 확인 회신은 영업일 기준 3일 안을 목표로 하고, 고쳐진 버전을 낼 때까지 비공개로 다룹니다
- 지원 버전은 최신 릴리스입니다

## 비밀값

- 비밀값(`DATABASE_URL`, `NEXTAUTH_SECRET`, `CURATOR_PASSWORD`, `BLOB_READ_WRITE_TOKEN`, `S3_*`, `REVALIDATE_SECRET`)은 서버 모드의 호스팅(Vercel) 환경 변수에만 두고 커밋하지 않습니다. 공개 데모(Cloudflare Pages 정적 데모)는 비밀값을 하나도 쓰지 않습니다(게스트 로그인은 브라우저 안 세션, 데이터는 빌드 때 넣은 시드). 이름은 각 앱의 `.env.example`과 `docs/DEPLOYMENT.md`에 있습니다
- `NEXT_PUBLIC_*`에 비밀값을 넣지 않습니다(`NEXT_PUBLIC_ARCHIVE_API_URL` 등 공개 주소만). 빌드 때 읽는 변수는 `turbo.json`의 `build.env`에 적습니다
- 공개 데모에 운영 DB 접속 정보나 유료 키를 넣지 않습니다. 개발은 `.env` 없이 PGlite로 돕니다

## 인증·권한

- 관리 화면은 NextAuth로 로그인합니다. 게스트 계정(`guest@rizer.dev`)은 저장·삭제·업로드가 거절되는 읽기 전용이며(`getEditor()`가 없으면 403), 큐레이터만 편집합니다
- 서버 코드(DB·인증·스토리지·공개 API)는 FSD 밖 `src/server`, `src/db`에 두고 `server-only`로 클라이언트 번들에 들어가지 않게 합니다
- 초안 미리보기는 서명된 주소(`slug`, 만료 시각, `REVALIDATE_SECRET`으로 만든 서명)로만 열립니다(`@rizer/domain/preview`). `?preview=1` 공개 API는 두 앱이 함께 가진 비밀값을 Bearer로 보내는 공개 사이트의 서버만 쓸 수 있습니다

## 공개 API와 입력

- 공개 API(`/api/public/*`)는 IP마다 분당 120번으로 제한하고(429 + `Retry-After`), 공개 사이트의 서버는 비밀값으로 제한을 받지 않습니다. 공개 사이트의 검색 API도 같은 한도로 따로 셉니다(`@rizer/domain/rate-limit`)
- 이미지 업로드는 형식(`ACCEPTED_TYPES`)과 크기(80 MB)를 검사하고 타일로 자릅니다. 서명된 주소로 올린 원본도 받아 온 실제 크기를 다시 봅니다(`processUploadAction`). 저장 키는 `safeKey`로 스토리지 밖으로 나가는 경로를 막고(`@rizer/storage`), 밖에서 받은 이동 주소는 `safeLocalPath`로 같은 사이트 안의 경로만 받습니다(`@rizer/domain`)
- 캐시 갱신(`POST /api/revalidate`)은 비밀값이 맞을 때만 받습니다

## 보안 헤더

두 앱의 `next.config.ts`와 `packages/config/security-headers.mjs`가 CSP 등 보안 헤더를 붙입니다. 관리 화면 CSP의 `allowEval`(Annotorious의 PixiJS)은 이유가 있어 둔 것입니다(`AGENTS.md`).

## 의존성

- `pnpm check static`이 `pnpm audit --prod --audit-level high`를 돌립니다(운영 의존성의 높음 이상 취약점)
- 개발 도구의 하위 의존성 취약점은 `pnpm-workspace.yaml` 설정으로 고치고, Dependabot PR은 ryushin01 커밋으로 다시 만들어 병합합니다
