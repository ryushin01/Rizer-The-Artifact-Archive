// 저장소의 package.json 실행 명령(scripts)이 의존성 버전 문자열로 덮이지 않았는지 지킵니다.
// 1.10.0의 의존성 일괄 갱신(#87)이 패키지 이름과 같은 스크립트(`storybook`)까지 "10.6.10"으로 바꿔 `pnpm storybook`이 깨졌습니다.
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "../../../../..");

/** 루트와 두 앱의 package.json에서 scripts를 읽습니다. */
function readScripts(relative: string): Record<string, string> {
  const parsed: unknown = JSON.parse(readFileSync(path.join(root, relative), "utf8"));
  if (typeof parsed !== "object" || parsed === null || !("scripts" in parsed)) return {};
  const { scripts } = parsed;
  if (typeof scripts !== "object" || scripts === null) return {};
  return Object.fromEntries(Object.entries(scripts).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

describe("package.json 실행 명령", () => {
  it.each(["package.json", "apps/web/package.json", "apps/admin/package.json"])("%s의 명령은 버전 문자열이 아니다", (file) => {
    // 버전처럼 생긴 값(예: 10.6.10, ^1.2.3)은 실행할 수 있는 명령이 아니다.
    const broken = Object.entries(readScripts(file)).filter(([, command]) => /^[\^~]?\d+\.\d+\.\d+/.test(command));
    expect(broken).toEqual([]);
  });

  it("Storybook을 여는 명령이 문서의 포트와 같다", () => {
    expect(readScripts("package.json").storybook).toBe("turbo run storybook --filter=@rizer/web");
    expect(readScripts("apps/web/package.json").storybook).toBe("storybook dev -p 6006");
    expect(readScripts("apps/admin/package.json").storybook).toBe("storybook dev -p 6007");
  });
});
