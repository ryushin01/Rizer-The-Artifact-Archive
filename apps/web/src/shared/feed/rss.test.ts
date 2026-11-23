import { describe, expect, it } from "vitest";

import { buildRss, escapeXml, type RssChannel, type RssItem } from "./rss";

const channel: RssChannel = {
  title: "Rizer Archive 유물·변경 소식",
  link: "https://rizer.example",
  description: "전설 속 유물을 소개하는 온라인 전시실의 새 소식",
  language: "ko",
  selfUrl: "https://rizer.example/feed.xml",
  lastBuildDate: new Date("2026-11-23T00:00:00Z"),
};

const item: RssItem = {
  title: "엑스칼리버 & 아발론 <개정>",
  link: "https://rizer.example/artifacts/excalibur",
  guid: "https://rizer.example/artifacts/excalibur#2026-11-23T00:00:00.000Z",
  guidIsPermaLink: false,
  pubDate: new Date("2026-11-23T00:00:00Z"),
  description: '돌에 꽂힌 "왕의 검" — it\'s <b>legend</b>',
};

describe("RSS 2.0 피드 만들기", () => {
  it("XML에서 뜻이 있는 글자를 이스케이프하고 제어 문자를 지운다", () => {
    expect(escapeXml(`a&b<c>d"e'f`)).toBe("a&amp;b&lt;c&gt;d&quot;e&apos;f");
    expect(escapeXml("가\u0000나\u0008다\u001f")).toBe("가나다");
  });

  it("채널 필수 요소와 자동 발견용 self 링크를 담는다", () => {
    const xml = buildRss(channel, [item]);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">');
    expect(xml).toContain("<title>Rizer Archive 유물·변경 소식</title>");
    expect(xml).toContain("<link>https://rizer.example</link>");
    expect(xml).toContain("<language>ko</language>");
    expect(xml).toContain('<atom:link href="https://rizer.example/feed.xml" rel="self" type="application/rss+xml"/>');
    expect(xml).toContain("<lastBuildDate>Mon, 23 Nov 2026 00:00:00 GMT</lastBuildDate>");
  });

  it("항목마다 title·link·guid·pubDate·description을 이스케이프해 담는다", () => {
    const xml = buildRss(channel, [item]);
    expect(xml).toContain("<title>엑스칼리버 &amp; 아발론 &lt;개정&gt;</title>");
    expect(xml).toContain("<link>https://rizer.example/artifacts/excalibur</link>");
    expect(xml).toContain('<guid isPermaLink="false">https://rizer.example/artifacts/excalibur#2026-11-23T00:00:00.000Z</guid>');
    expect(xml).toContain("<pubDate>Mon, 23 Nov 2026 00:00:00 GMT</pubDate>");
    expect(xml).toContain("<description>돌에 꽂힌 &quot;왕의 검&quot; — it&apos;s &lt;b&gt;legend&lt;/b&gt;</description>");
  });

  it("guid가 주소이면 isPermaLink를 참으로 둔다", () => {
    const xml = buildRss(channel, [{ ...item, guid: item.link, guidIsPermaLink: true }]);
    expect(xml).toContain(`<guid isPermaLink="true">${item.link}</guid>`);
  });

  it("항목이 없어도 올바른 피드를 낸다", () => {
    const xml = buildRss(channel, []);
    expect(xml).toContain("</channel></rss>");
    expect(xml).not.toContain("<item>");
  });
});
