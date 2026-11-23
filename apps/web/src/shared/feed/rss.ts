export type RssChannel = {
  title: string;
  link: string;
  description: string;
  language: string;
  /** 이 피드 자신의 주소(atom:link rel="self") */
  selfUrl: string;
  lastBuildDate: Date;
};

export type RssItem = {
  title: string;
  link: string;
  guid: string;
  /** guid가 그대로 열리는 주소이면 참 */
  guidIsPermaLink?: boolean;
  pubDate: Date;
  /** 꾸밈 없는 글. 이스케이프는 buildRss가 한다. */
  description: string;
};

// XML 1.0에서 쓸 수 없는 제어 문자
const INVALID_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

export function escapeXml(text: string): string {
  return text
    .replace(INVALID_XML, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

// RFC 822 날짜. toUTCString()이 "Mon, 23 Nov 2026 00:00:00 GMT"를 낸다.
const rfc822 = (date: Date) => date.toUTCString();

export function buildRss(channel: RssChannel, items: readonly RssItem[]): string {
  const itemXml = items
    .map(
      (item) =>
        "<item>" +
        `<title>${escapeXml(item.title)}</title>` +
        `<link>${escapeXml(item.link)}</link>` +
        `<guid isPermaLink="${item.guidIsPermaLink ? "true" : "false"}">${escapeXml(item.guid)}</guid>` +
        `<pubDate>${rfc822(item.pubDate)}</pubDate>` +
        `<description>${escapeXml(item.description)}</description>` +
        "</item>",
    )
    .join("");
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>' +
    `<title>${escapeXml(channel.title)}</title>` +
    `<link>${escapeXml(channel.link)}</link>` +
    `<description>${escapeXml(channel.description)}</description>` +
    `<language>${escapeXml(channel.language)}</language>` +
    `<lastBuildDate>${rfc822(channel.lastBuildDate)}</lastBuildDate>` +
    `<atom:link href="${escapeXml(channel.selfUrl)}" rel="self" type="application/rss+xml"/>` +
    itemXml +
    "</channel></rss>"
  );
}
