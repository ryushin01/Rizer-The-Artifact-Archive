/**
 * 공개 게스트 계정(읽기 전용). 포트폴리오 방문자가 둘러볼 수 있게 로그인 화면에 공개한다.
 * 시드(db/seed.ts)와 정적 데모의 브라우저 로그인(shared/auth/client.demo.ts)이 함께 쓴다.
 */
export const GUEST_ACCOUNT = { email: "guest@rizer.dev", password: "guest1234" } as const;
