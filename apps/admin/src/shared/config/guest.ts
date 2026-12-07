// 공개 게스트 계정입니다.

/**
 * 공개 게스트 계정(읽기 전용). 포트폴리오 방문자가 둘러볼 수 있게 로그인 화면에 공개합니다.
 * 시드(db/seed.ts)와 정적 데모의 브라우저 로그인(shared/auth/client.demo.ts)이 함께 씁니다.
 * 쓰기 권한이 없는 계정이라 비밀번호를 코드에 두어도 됩니다. 큐레이터 비밀번호는 환경 변수로만 둡니다.
 */
export const GUEST_ACCOUNT = { email: "guest@rizer.dev", password: "guest1234" } as const;
