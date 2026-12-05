# ADR-001: 관리 화면이 데이터를 갖고 전시실은 공개 API만 읽는 두 앱 구성

- 상태: 승인됨
- 작성일: 2026-11-16

## 배경

전시실(공개 웹)은 많은 방문자가 읽기만 하고, 큐레이터는 유물·해설·주석을 편집합니다. 개발 중에는 DB 없이(.env 없이) 돌아야 하고, 운영 DB나 관리 화면이 끊겨도 전시실이 비지 않아야 합니다(`docs/development.md`의 오프라인·로컬 실행).

## 검토한 대안

1. 한 앱에서 공개 화면과 편집 화면을 모두 제공
2. 전시실이 DB를 직접 읽는 두 앱
3. 관리 화면이 DB·스토리지를 갖고, 전시실은 관리 화면의 공개 API만 읽는 두 앱

## 결정

3번. pnpm + Turborepo 모노레포에서 `apps/admin`(Next.js 16, Drizzle, PGlite·Neon, NextAuth)이 데이터의 주인이며 `/api/public/artifacts`, `/api/public/artifacts/:slug`를 내보내고, `apps/web`은 DB를 모르고 서버에서 이 API를 `'use cache'` + `cacheTag`로 읽습니다. 관리 화면이 저장하면 전시실의 `POST /api/revalidate`로 태그를 비웁니다. 계약 타입은 `packages/domain`(`api.ts`)에 둡니다. 공개 API가 8초 안에 답하지 못하면 전시실은 사본(`archive-snapshot.json`)으로 대신 답합니다.

## 이유

- 전시실이 DB를 몰라 개발 중 PGlite를 한 프로세스만 열게 되는 문제가 없고, 읽기 부하가 캐시에 흡수됩니다
- 전시실은 styled-components + Redux Toolkit + redux-saga, 관리 화면은 shadcn/ui로 스타일 체계를 섞지 않고 각자 최적화할 수 있습니다
- 관리 화면이나 DB가 끊겨도 사본으로 전시실이 뜹니다

## 결과와 주의

- 유물·해설 시드를 바꾸면 전시실 사본도 다시 만들어야 합니다(`pnpm --filter @rizer/web snapshot`)
- 공개 API는 누구나 부를 수 있어 IP마다 분당 120번으로 제한하고, 전시실 서버는 두 앱이 가진 `REVALIDATE_SECRET`을 Bearer로 보내 제한을 받지 않습니다
- 공개 사이트 주소를 바꿀 때는 `docs/deployment.md`의 순서를 지킵니다
