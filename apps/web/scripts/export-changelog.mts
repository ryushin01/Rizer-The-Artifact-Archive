/**
 * 저장소 루트의 CHANGELOG.md를 읽어 RSS 피드(/feed.xml)가 쓰는 src/shared/feed/changelog-entries.json을 만든다.
 * 서버리스 함수에는 앱 폴더 밖 파일(CHANGELOG.md)이 없으므로 빌드 전에 이 사본을 커밋해 둔다.
 * CHANGELOG.md를 고칠 때마다 다시 실행한다(안 하면 changelog.test.ts가 실패한다).
 *
 * 쓰는 법: pnpm --filter @rizer/web changelog
 */
import { readFile, writeFile } from "node:fs/promises";

import { parseChangelog } from "../src/shared/feed/changelog.ts";

const SRC = new URL("../../../CHANGELOG.md", import.meta.url);
const OUT = new URL("../src/shared/feed/changelog-entries.json", import.meta.url);

const entries = parseChangelog(await readFile(SRC, "utf8"));
await writeFile(OUT, `${JSON.stringify(entries, null, 2)}\n`);
console.log(`변경 기록 ${entries.length}건을 ${OUT.pathname}에 썼습니다.`);
