// CHANGELOG.md를 RSS 피드 항목으로 바꾸는 코드입니다.

import type { RssItem } from "./rss";

// 버전 하나의 요약(버전, 날짜, 첫 줄 요약)
export type ChangelogEntry = { version: string; date: string; summary: string };

// 릴리스 링크의 기준 주소, 버전 제목을 찾는 정규식(## 1.2.3 — 2026-11-23), 요약의 최대 길이
const REPO_URL = "https://github.com/ryushin01/Rizer-The-Artifact-Archive";
const HEADING = /^##\s+(\d+\.\d+\.\d+)\s+[—-]\s+(\d{4}-\d{2}-\d{2})\s*$/;
const MAX_SUMMARY = 280;

/** 마크다운 꾸밈(링크·강조·코드·목록 기호·이스케이프 역슬래시)을 벗겨 순수한 글로. 정규식의 `$1`은 첫째 괄호가 잡은 글(링크의 글자)입니다. */
function plain(line: string): string {
  return line
    .replace(/^[-*]\s+/, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*]/g, "")
    .replace(/\\([~_#])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

// 너무 긴 요약은 잘라 말줄임표를 붙입니다.
function truncate(text: string): string {
  return text.length <= MAX_SUMMARY ? text : `${text.slice(0, MAX_SUMMARY - 1)}…`;
}

/** CHANGELOG.md에서 버전별 첫 줄 요약을 읽습니다(최신이 위). */
export function parseChangelog(markdown: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = [];
  let current: { version: string; date: string; summary: string } | undefined;
  for (const line of markdown.split(/\r?\n/)) {
    // 버전 제목 줄을 만나면 새 항목을 시작합니다.
    const heading = HEADING.exec(line);
    if (heading) {
      current = { version: heading[1] ?? "", date: heading[2] ?? "", summary: "" };
      entries.push(current);
      continue;
    }
    // 아직 버전을 만나지 않았거나, 이미 요약을 찾았거나, 소제목이거나, 빈 줄이면 건너뜁니다. 그 밖의 첫 줄이 요약이 됩니다.
    if (!current || current.summary || /^#{1,6}\s/.test(line) || !line.trim()) continue;
    current.summary = truncate(plain(line));
  }
  return entries;
}

/** 변경 기록을 피드 항목으로. 날짜는 한국 시간 자정으로 잡습니다(+09:00). */
export function changelogFeedItems(entries: readonly ChangelogEntry[]): RssItem[] {
  return entries.map(({ version, date, summary }) => {
    const link = `${REPO_URL}/releases/tag/v${version}`;
    return {
      title: `Rizer Archive v${version} 업데이트`,
      link,
      guid: link,
      guidIsPermaLink: true,
      pubDate: new Date(`${date}T00:00:00+09:00`),
      description: summary,
    };
  });
}
