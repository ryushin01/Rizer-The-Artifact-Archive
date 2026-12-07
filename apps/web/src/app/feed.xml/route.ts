// /feed.xml(RSS 피드)을 만드는 라우트 핸들러입니다. 폴더 이름이 곧 주소이고, GET 함수가 그 주소의 GET 요청을 처리합니다.

import { galleryName, kindName } from "@rizer/domain";

import { atRequestTime, getArtifacts } from "@/shared/api/index.server";
import { siteUrl } from "@/shared/config";

export { staticRouteParams as generateStaticParams } from "@/shared/config";
import { buildRss, changelogFeedItems, type RssItem } from "@/shared/feed";
import changelogEntries from "@/shared/feed/changelog-entries.json";

// 피드 전체의 최대 항목 수와, 그중 유물 소식의 최대 수입니다.
const MAX_ITEMS = 50;
const MAX_ARTIFACTS = 30;

/**
 * 유물 추가·수정 소식과 변경 기록(릴리스)을 합친 RSS 2.0 피드(한국어).
 * 요청 때 만듭니다(sitemap.ts와 같은 이유: 빌드 중에는 어드민 API가 꺼져 있을 수 있고, 목록은 캐시된 함수가 읽습니다).
 * 어드민에 닿지 못하면 저장해 둔 사본으로 만들므로 외부 연결 없이도 피드가 나옵니다.
 */
export async function GET(): Promise<Response> {
  await atRequestTime();
  const base = siteUrl();
  const { items } = await getArtifacts();

  // 최근에 고친 유물부터 30건. toSorted는 원래 배열을 건드리지 않고 "정렬된 새 배열"을 돌려줍니다(sort는 원래 배열을 바꿉니다).
  // updatedAt은 ISO 날짜 글자열이라 글자 비교(localeCompare)가 곧 시간 순서입니다.
  const artifactItems: RssItem[] = items
    .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_ARTIFACTS)
    .map((a) => ({
      title: a.title,
      link: `${base}/artifacts/${a.slug}`,
      // 수정되면 새 소식으로 보이도록 갱신 시각을 guid(항목의 고유 이름)에 넣습니다.
      guid: `${base}/artifacts/${a.slug}#${a.updatedAt}`,
      pubDate: new Date(a.updatedAt),
      description: `${galleryName(a.gallery, "ko")} · ${kindName(a.kind, "ko")}: ${a.summary}`,
    }));

  // 유물 소식과 변경 기록을 합쳐 최신순으로 50건만 남깁니다.
  const all = [...artifactItems, ...changelogFeedItems(changelogEntries)]
    .toSorted((a, b) => b.pubDate.getTime() - a.pubDate.getTime())
    .slice(0, MAX_ITEMS);

  // 채널 정보와 항목들로 XML 글자열을 만듭니다.
  const xml = buildRss(
    {
      title: "Rizer Archive 유물·변경 소식",
      link: `${base}/`,
      description: "전설 속 유물을 딥줌으로 살펴보는 온라인 전시실의 유물 추가·수정 소식과 변경 기록",
      language: "ko",
      selfUrl: `${base}/feed.xml`,
      // 가장 최근 항목의 날짜. 항목이 하나도 없으면 1970-01-01로 둡니다.
      lastBuildDate: all[0]?.pubDate ?? new Date(0),
    },
    all,
  );

  // s-maxage=3600: CDN이 1시간 동안 보관합니다. stale-while-revalidate: 그 뒤 하루 동안은 옛 응답을 주면서 뒤에서 새로 받습니다.
  return new Response(xml, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
