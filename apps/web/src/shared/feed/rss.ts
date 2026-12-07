// RSS 2.0 XML을 만드는 순수 함수들입니다. 외부 라이브러리 없이 글자열을 이어 붙여 만듭니다.

// 피드 전체(채널)의 정보
export type RssChannel = {
  title: string;
  link: string;
  description: string;
  language: string;
  selfUrl: string;
  lastBuildDate: Date;
};

// 피드 항목 하나
export type RssItem = {
  title: string;
  link: string;
  guid: string;
  guidIsPermaLink?: boolean;
  pubDate: Date;
  description: string;
};

// XML 1.0에서 쓸 수 없는 제어 문자
const INVALID_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

/** XML에서 뜻이 있는 문자(&, <, >, 따옴표)를 안전한 표기로 바꿉니다. 바꾸지 않으면 유물 설명의 `<`가 태그로 읽혀 피드가 깨집니다. &를 가장 먼저 바꿔야 합니다. */
export function escapeXml(text: string): string {
  return text
    .replace(INVALID_XML, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

// RFC 822 날짜. toUTCString()이 "Mon, 23 Nov 2026 00:00:00 GMT"를 냅니다.
const rfc822 = (date: Date) => date.toUTCString();

/** 채널 정보와 항목들로 RSS XML 글자열을 만듭니다. 들어가는 글은 모두 escapeXml을 거칩니다. */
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
