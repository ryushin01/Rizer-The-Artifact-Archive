// /robots.txt를 만드는 파일입니다(파일 이름이 약속). 검색 엔진 로봇에게 어디를 읽어도 되는지 알립니다.

import type { MetadataRoute } from "next";

import { siteUrl } from "@/shared/config";

// 정적 데모에서는 이 라우트를 빌드 때 파일로 만들어야 해서 generateStaticParams를 내보냅니다(서버 모드에서는 undefined).
export { staticRouteParams as generateStaticParams } from "@/shared/config";

/** 모든 로봇에게 전체를 허용하되 /api/는 막고, 사이트맵 주소를 알려 줍니다. */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: "/api/" }], sitemap: `${siteUrl()}/sitemap.xml` };
}
