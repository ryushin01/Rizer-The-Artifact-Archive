import { galleryName, kindName } from "@rizer/domain";

import { atRequestTime, getArtifacts } from "@/shared/api/index.server";
import { siteUrl } from "@/shared/config";

export { staticRouteParams as generateStaticParams } from "@/shared/config";
import { buildRss, changelogFeedItems, type RssItem } from "@/shared/feed";
import changelogEntries from "@/shared/feed/changelog-entries.json";

const MAX_ITEMS = 50;
const MAX_ARTIFACTS = 30;

/**
 * 유물 추가·수정 소식과 변경 기록(릴리스)을 합친 RSS 2.0 피드(한국어).
 * 요청 때 만든다(sitemap.ts와 같은 이유: 빌드 중에는 어드민 API가 꺼져 있을 수 있고, 목록은 캐시된 함수가 읽는다).
 * 어드민에 닿지 못하면 저장해 둔 사본으로 만들므로 외부 연결 없이도 피드가 나온다.
 */
export async function GET(): Promise<Response> {
  await atRequestTime();
  const base = siteUrl();
  const { items } = await getArtifacts();

  const artifactItems: RssItem[] = items
    .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_ARTIFACTS)
    .map((a) => ({
      title: a.title,
      link: `${base}/artifacts/${a.slug}`,
      // 수정되면 새 소식으로 보이도록 갱신 시각을 guid에 넣는다.
      guid: `${base}/artifacts/${a.slug}#${a.updatedAt}`,
      pubDate: new Date(a.updatedAt),
      description: `${galleryName(a.gallery, "ko")} · ${kindName(a.kind, "ko")}: ${a.summary}`,
    }));

  const all = [...artifactItems, ...changelogFeedItems(changelogEntries)]
    .toSorted((a, b) => b.pubDate.getTime() - a.pubDate.getTime())
    .slice(0, MAX_ITEMS);

  const xml = buildRss(
    {
      title: "Rizer Archive 유물·변경 소식",
      link: `${base}/`,
      description: "전설 속 유물을 딥줌으로 살펴보는 온라인 전시실의 유물 추가·수정 소식과 변경 기록",
      language: "ko",
      selfUrl: `${base}/feed.xml`,
      lastBuildDate: all[0]?.pubDate ?? new Date(0),
    },
    all,
  );

  return new Response(xml, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
