// 환경 변수를 읽는 곳입니다.

/** 공개 사이트 주소. 어드민에서 "공개 사이트에서 보기" 링크에 씁니다. */
export const webUrl = () => (process.env.WEB_URL || "http://localhost:3001").replace(/\/$/, "");

/**
 * 정적 데모 빌드(NEXT_PUBLIC_DEMO=1, Cloudflare Pages)인지. 서버 없이 시드로 모든 화면을 빌드 때 그리고,
 * 로그인은 브라우저 안의 게스트 세션(shared/auth/client.demo.ts)으로 합니다. 저장·삭제·업로드는 없습니다(게스트는 읽기 전용).
 */
export const isStaticDemo = process.env.NEXT_PUBLIC_DEMO === "1";
