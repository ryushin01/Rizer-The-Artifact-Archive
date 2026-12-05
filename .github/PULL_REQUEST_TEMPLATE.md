## 무엇을 왜 바꿨나요

<!-- 변경 내용을 1~3줄로, 목적은 하나만 -->

## 바뀐 곳

- [ ] 전시실(`apps/web`)
- [ ] 관리 화면(`apps/admin`)
- [ ] `packages/*`(config·domain·storage·tiles·ui)
- [ ] DB 스키마·마이그레이션(운영 Neon에 자동 적용되므로 되돌리기 어려운 변경은 먼저 확인)
- [ ] 문서·CI·도구

## 검사 결과

- [ ] `pnpm check`(또는 바뀐 단계)를 통과했습니다
- [ ] 버그를 고쳤다면 고치기 전에 실패하는 테스트를 넣었습니다
- [ ] 화면이 바뀌면 키보드·대비·axe를 확인했고 스크린샷을 붙였습니다
- [ ] CHANGELOG.md를 고쳤다면 `pnpm --filter @rizer/web changelog`로 RSS 사본도 함께 커밋했습니다
- [ ] 유물·해설 시드를 바꿨다면 전시실 사본(`snapshot`)과 `docs/credits.md`, 영어 번역을 맞췄습니다
- [ ] 비밀값을 `NEXT_PUBLIC_*`에 넣거나 커밋하지 않았습니다
- [ ] 버전을 올렸다면 루트·두 앱 `package.json`·README 배지·`CHANGELOG.md`를 맞췄습니다

## 스크린샷

<!-- 화면 변경이 있으면 전·후를 붙여 주세요 -->
