import { describe, expect, it } from "vitest";

import { READ_ONLY_MESSAGE } from "@/entities/user";

import { saveAnnotationsAction } from "./actions.demo";

describe("정적 데모의 주석 저장", () => {
  it("게스트만 있으므로 저장하지 않고 읽기 전용 안내를 돌려준다", async () => {
    expect(await saveAnnotationsAction("art_excalibur", [], 1)).toEqual({ ok: false, message: READ_ONLY_MESSAGE });
  });
});
