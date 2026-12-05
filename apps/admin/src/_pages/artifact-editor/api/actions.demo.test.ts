import { describe, expect, it } from "vitest";

import { READ_ONLY_MESSAGE } from "@/entities/user";

import { deleteArtifactAction, saveArtifactAction, setStatusAction } from "./actions.demo";
import { processUploadAction, requestUploadAction } from "./upload-actions.demo";

// 정적 데모(NEXT_PUBLIC_DEMO=1)에는 게스트만 있으므로, 서버 모드의 게스트와 같은 안내로 거절하고 아무것도 바꾸지 않는다.
describe("정적 데모의 유물 편집 액션", () => {
  it("저장은 입력값을 그대로 돌려주며 읽기 전용 안내를 띄운다", async () => {
    const form = new FormData();
    form.set("title", "엑스칼리버");
    const state = await saveArtifactAction({ status: "idle" }, form);
    expect(state).toMatchObject({ status: "error", formError: READ_ONLY_MESSAGE, values: { title: "엑스칼리버" } });
  });

  it("공개 전환·삭제·업로드도 거절한다", async () => {
    const refused = { ok: false, message: READ_ONLY_MESSAGE };
    expect(await setStatusAction("art_excalibur", "draft")).toEqual(refused);
    expect(await deleteArtifactAction("art_excalibur")).toEqual(refused);
    expect(await requestUploadAction("art_excalibur", "image/png", 1024)).toEqual(refused);
    expect(await processUploadAction("art_excalibur", "artifacts/art_excalibur/original.png")).toEqual(refused);
  });
});
