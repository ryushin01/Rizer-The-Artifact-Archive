import type { RssItem } from "./rss";

export type ChangelogEntry = { version: string; date: string; summary: string };

const REPO_URL = "https://github.com/ryushin01/Rizer-The-Artifact-Archive";
const HEADING = /^##\s+(\d+\.\d+\.\d+)\s+[—-]\s+(\d{4}-\d{2}-\d{2})\s*$/;
const MAX_SUMMARY = 280;

/** 마크다운 꾸밈(링크·강조·코드·목록 기호)을 벗겨 순수한 글로 */
function plain(line: string): string {
  return line
    .replace(/^[-*]\s+/, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(text: string): string {
  return text.length <= MAX_SUMMARY ? text : `${text.slice(0, MAX_SUMMARY - 1)}…`;
}

/** CHANGELOG.md에서 버전별 첫 줄 요약을 읽는다(최신이 위). */
export function parseChangelog(markdown: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = [];
  let current: { version: string; date: string; summary: string } | undefined;
  for (const line of markdown.split(/\r?\n/)) {
    const heading = HEADING.exec(line);
    if (heading) {
      current = { version: heading[1] ?? "", date: heading[2] ?? "", summary: "" };
      entries.push(current);
      continue;
    }
    if (!current || current.summary || /^#{1,6}\s/.test(line) || !line.trim()) continue;
    current.summary = truncate(plain(line));
  }
  return entries;
}

/** 변경 기록을 피드 항목으로. 날짜는 한국 시간 자정으로 잡는다. */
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
