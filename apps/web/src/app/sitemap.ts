// /sitemap.xml을 만드는 파일입니다(파일 이름이 약속). 검색 엔진에 이 사이트의 모든 화면 주소를 알려 줍니다.

import type { MetadataRoute } from "next";

import { MISSION_SLUGS } from "@/_pages/appraisal";
import { LOST_SLUGS } from "@/_pages/lost";
import { atRequestTime, getArtifacts } from "@/shared/api/index.server";
import { siteUrl } from "@/shared/config";
import { localePath } from "@/shared/i18n";

export { staticRouteParams as generateStaticParams } from "@/shared/config";

/** 요청 때 만듭니다. 빌드 중에는 어드민 API가 꺼져 있을 수 있습니다(목록 자체는 캐시된 함수가 읽습니다). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // "여기부터는 요청이 왔을 때 실행한다"는 표시입니다(정적 데모에서는 아무 일도 하지 않고 빌드 때 만듭니다).
  await atRequestTime();
  const base = siteUrl();
  const { items } = await getArtifacts();
  // 한국어판과 영어판은 서로의 다른 언어 주소입니다(hreflang). 페이지 메타데이터의 alternates와 같습니다.
  // 영어 주소는 화면과 같은 규칙(localePath)으로 만듭니다.
  const languages = (path: string) => ({
    alternates: { languages: { ko: `${base}${path}`, en: `${base}${localePath("en", path)}` } },
  });
  // 한국어 화면들 다음에 영어 화면들을 나열합니다. `...items.map(…)`은 유물마다 만든 항목을 배열에 펼쳐 넣습니다.
  // priority는 화면끼리의 상대적인 중요도(0~1), changeFrequency는 바뀌는 주기의 귀띔입니다.
  const features = [
    "/appraisals",
    ...MISSION_SLUGS.map((slug) => `/appraisals/${slug}`),
    "/lost",
    ...LOST_SLUGS.map((slug) => `/lost/${slug}`),
  ];
  return [
    { url: `${base}/`, changeFrequency: "monthly", priority: 1, ...languages("/") },
    { url: `${base}/artifacts`, changeFrequency: "weekly", priority: 0.8, ...languages("/artifacts") },
    ...items.map((a) => ({
      url: `${base}/artifacts/${a.slug}`,
      lastModified: a.updatedAt,
      priority: 0.6,
      ...languages(`/artifacts/${a.slug}`),
    })),
    ...features.map((path) => ({ url: `${base}${path}`, changeFrequency: "monthly" as const, priority: 0.6, ...languages(path) })),
    { url: `${base}/en`, changeFrequency: "monthly", priority: 0.9, ...languages("/") },
    { url: `${base}/en/artifacts`, changeFrequency: "weekly", priority: 0.7, ...languages("/artifacts") },
    ...items.map((a) => ({
      url: `${base}/en/artifacts/${a.slug}`,
      lastModified: a.updatedAt,
      priority: 0.5,
      ...languages(`/artifacts/${a.slug}`),
    })),
    ...features.map((path) => ({ url: `${base}/en${path}`, changeFrequency: "monthly" as const, priority: 0.5, ...languages(path) })),
  ];
}
