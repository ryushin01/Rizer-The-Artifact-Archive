import { describe, expect, it } from "vitest";

import { READ_ONLY_MESSAGE } from "@/entities/user";

import { setStatusesAction } from "./actions.demo";

// 정적 데모(NEXT_PUBLIC_DEMO=1)에는 게스트만 있으므로, 서버 모드의 게스트와 같은 안내로 거절하고 아무것도 바꾸지 않는다.
describe("정적 데모의 일괄 공개 액션", () => {
  it("고른 유물이 있어도 읽기 전용 안내로 거절한다", async () => {
    const form = new FormData();
    form.append("ids", "art_excalibur");
    form.set("status", "draft");
    expect(await setStatusesAction(form)).toEqual({ ok: false, message: READ_ONLY_MESSAGE });
  });
});
