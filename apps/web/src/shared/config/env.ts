// 환경 변수(배포마다 달라지는 값)를 읽는 곳입니다. 화면 코드가 process.env를 직접 읽지 않고 이 함수들만 쓰게 하면 기본값과 가공 규칙이 한곳에 모입니다.
// NEXT_PUBLIC_으로 시작하는 변수만 브라우저 번들에 들어갑니다. 번들은 누구나 열어 볼 수 있으니 비밀값은 절대 그 이름으로 두지 않습니다.

/** 어드민 공개 API 주소. 서버는 ARCHIVE_API_URL, 브라우저는 NEXT_PUBLIC_ARCHIVE_API_URL을 씁니다. */
export function apiBase(): string {
  // 서버인지 브라우저인지는 window가 있는지로 압니다. 서버는 내부 주소(ARCHIVE_API_URL)를 먼저 씁니다.
  const url = typeof window === "undefined" ? process.env.ARCHIVE_API_URL : process.env.NEXT_PUBLIC_ARCHIVE_API_URL;
  // 값이 없으면 차례로 다음 후보를 씁니다(`||`는 빈 글자열도 "없음"으로 칩니다). 끝의 `/`는 떼어 내 `${base}/경로`가 `//`로 겹치지 않게 합니다.
  return (url || process.env.NEXT_PUBLIC_ARCHIVE_API_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** 이 사이트의 바깥 주소(사이트맵·메타데이터) */
export const siteUrl = () => (process.env.SITE_URL || "http://localhost:3001").replace(/\/$/, "");

/** 정적 데모 빌드(NEXT_PUBLIC_DEMO=1, Cloudflare Pages)인지. 서버 없이 저장해 둔 사본으로 모든 화면을 미리 그립니다. */
export const isStaticDemo = process.env.NEXT_PUBLIC_DEMO === "1";

/**
 * 사이트맵·robots·RSS 피드 라우트의 generateStaticParams. 서버 모드는 없음(Cache Components가 요청 때 만들고 캐시함).
 * 정적 데모는 정적 내보내기가 이 라우트들을 빌드 때 파일로 만들게 합니다(GET 라우트에 force-static·revalidate·generateStaticParams 중
 * 하나가 있어야 하는데, 앞의 둘은 Cache Components와 함께 쓸 수 없고 다른 모듈에서 다시 내보낼 수도 없습니다).
 */
export const staticRouteParams = isStaticDemo ? () => [{}] : undefined;
