import type { MetadataRoute } from "next";

import { siteUrl } from "@/shared/config";

export { staticRouteParams as generateStaticParams } from "@/shared/config";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: "/api/" }], sitemap: `${siteUrl()}/sitemap.xml` };
}
