import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import entries from "./changelog-entries.json";
import { changelogFeedItems, parseChangelog } from "./changelog";

const SAMPLE = `# 변경 기록

## 1.4.1 — 2026-11-23

- 수정: 관리 화면 로고가 \`/_next/image\`로 요청되어 깨지던 문제. **로고만** [최적화](https://example.com)를 건너뜁니다.

## 1.4.0 — 2026-11-22

관리 화면의 겉모습을 바꿨습니다. 기능·데이터는 그대로입니다.

### 셸

- 왼쪽 사이드바를 없앴습니다
`;

describe("변경 기록(CHANGELOG) 읽기", () => {
  it("버전·날짜·첫 줄 요약을 읽고 마크다운 꾸밈을 벗긴다", () => {
    expect(parseChangelog(SAMPLE)).toEqual([
      {
        version: "1.4.1",
        date: "2026-11-23",
        summary: "수정: 관리 화면 로고가 /_next/image로 요청되어 깨지던 문제. 로고만 최적화를 건너뜁니다.",
      },
      { version: "1.4.0", date: "2026-11-22", summary: "관리 화면의 겉모습을 바꿨습니다. 기능·데이터는 그대로입니다." },
    ]);
  });

  it("마크다운 이스케이프(0.81\\~0.99)는 역슬래시를 뗀다", () => {
    const [entry] = parseChangelog("## 1.0.0 — 2026-11-20\n\n- 0.81\\~0.99로 갈림\n");
    expect(entry?.summary).toBe("0.81~0.99로 갈림");
  });

  it("긴 요약은 280자에서 줄임표로 자른다", () => {
    const long = `## 1.0.0 — 2026-11-20\n\n${"가".repeat(400)}\n`;
    const [entry] = parseChangelog(long);
    expect(entry?.summary.length).toBe(280);
    expect(entry?.summary.endsWith("…")).toBe(true);
  });

  it("피드 항목은 GitHub 릴리스 주소를 링크와 guid로 쓰고 한국 시간 자정으로 날짜를 잡는다", () => {
    const [item] = changelogFeedItems(parseChangelog(SAMPLE));
    expect(item?.title).toBe("Rizer Archive v1.4.1 업데이트");
    expect(item?.link).toBe("https://github.com/ryushin01/Rizer-The-Artifact-Archive/releases/tag/v1.4.1");
    expect(item?.guid).toBe(item?.link);
    expect(item?.guidIsPermaLink).toBe(true);
    expect(item?.pubDate.toISOString()).toBe("2026-11-22T15:00:00.000Z");
  });

  it("저장소의 CHANGELOG.md와 changelog-entries.json이 같다(바꿨다면 pnpm --filter @rizer/web changelog)", () => {
    const root = path.resolve(import.meta.dirname, "../../../../..");
    const markdown = readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
    expect(entries).toEqual(parseChangelog(markdown));
    expect(entries.length).toBeGreaterThan(0);
  });
});
