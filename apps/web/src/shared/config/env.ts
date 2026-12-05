/** 어드민 공개 API 주소. 서버는 ARCHIVE_API_URL, 브라우저는 NEXT_PUBLIC_ARCHIVE_API_URL을 쓴다. */
export function apiBase(): string {
  const url = typeof window === "undefined" ? process.env.ARCHIVE_API_URL : process.env.NEXT_PUBLIC_ARCHIVE_API_URL;
  return (url || process.env.NEXT_PUBLIC_ARCHIVE_API_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** 이 사이트의 바깥 주소(사이트맵·메타데이터) */
export const siteUrl = () => (process.env.SITE_URL || "http://localhost:3001").replace(/\/$/, "");

/** 정적 데모 빌드(NEXT_PUBLIC_DEMO=1, Cloudflare Pages)인지. 서버 없이 저장해 둔 사본으로 모든 화면을 미리 그린다. */
export const isStaticDemo = process.env.NEXT_PUBLIC_DEMO === "1";

/**
 * 사이트맵·robots·RSS 피드 라우트의 generateStaticParams. 서버 모드는 없음(Cache Components가 요청 때 만들고 캐시함).
 * 정적 데모는 정적 내보내기가 이 라우트들을 빌드 때 파일로 만들게 한다(GET 라우트에 force-static·revalidate·generateStaticParams 중
 * 하나가 있어야 하는데, 앞의 둘은 Cache Components와 함께 쓸 수 없고 다른 모듈에서 다시 내보낼 수도 없다).
 */
export const staticRouteParams = isStaticDemo ? () => [{}] : undefined;
