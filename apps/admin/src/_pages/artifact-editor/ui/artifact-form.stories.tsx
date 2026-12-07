import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked, userEvent, waitFor, within } from "storybook/test";

import { makeArtifactFixture } from "@/entities/artifact";

import { saveArtifactAction } from "../api/actions";
import { ArtifactForm } from "./artifact-form";

const meta = {
  title: "Pages/ArtifactEditor/ArtifactForm",
  component: ArtifactForm,
  args: { readOnly: false },
} satisfies Meta<typeof ArtifactForm>;
export default meta;

/** 새 유물. 서버가 검증에 실패하면 오류를 칸에 잇고(설명과 함께 읽힘) 첫 오류 칸으로 초점을 옮긴다. */
export const ValidationError: StoryObj<typeof meta> = {
  beforeEach: () => {
    mocked(saveArtifactAction).mockResolvedValue({
      status: "error",
      fieldErrors: { slug: ["소문자, 숫자, 하이픈(-)만 쓸 수 있습니다."] },
      values: { slug: "Bad Slug" },
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "만들기" }));
    // 서버 액션이 돌아오면 폼을 다시 그리고 첫 오류 칸으로 초점을 옮긴다(바쁜 컴퓨터에서는 1초를 넘기도 한다).
    await waitFor(() => expect(canvas.getByLabelText("주소")).toHaveAttribute("aria-invalid", "true"), { timeout: 5000 });
    const slug = canvas.getByLabelText("주소");
    await waitFor(() => expect(slug).toHaveFocus(), { timeout: 5000 });
    await expect(slug).toHaveAccessibleDescription(/소문자, 숫자, 하이픈\(-\)만 쓸 수 있습니다/);
    await expect(canvas.getByRole("alert")).toHaveTextContent("입력값 1곳을 확인해 주세요.");
  },
};

/** 기존 유물을 고칠 때는 폼이 그린 내용의 버전을 함께 보내(낙관적 잠금) 그사이 다른 곳의 저장을 덮어쓰지 않는다. */
export const Edit: StoryObj<typeof meta> = {
  args: { artifact: makeArtifactFixture(0), version: 3 },
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector("form")!;
    await expect(form.querySelector('input[name="expectedVersion"]')).toHaveValue("3");
    await expect(within(canvasElement).getByLabelText("이름")).toHaveValue("엑스칼리버");
  },
};

/** 게스트는 읽기 전용으로 본다. */
export const ReadOnly: StoryObj<typeof meta> = {
  args: { artifact: makeArtifactFixture(1), readOnly: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByLabelText("이름")).toHaveAttribute("readonly");
  },
};

/** 운영 DB가 끊긴 데모 모드: 저장 단추를 끄고 단추 옆 문구로 이유를 알린다. */
export const Offline: StoryObj<typeof meta> = {
  args: {
    artifact: makeArtifactFixture(1),
    readOnly: true,
    disabledReason: "데이터베이스에 연결할 수 없어 지금은 저장·삭제할 수 없습니다. 연결이 돌아오면 다시 할 수 있습니다.",
  },
  play: async ({ canvasElement }) => {
    const save = within(canvasElement).getByRole("button", { name: "저장" });
    await expect(save).toBeDisabled();
    await expect(save).toHaveAccessibleDescription(/데이터베이스에 연결할 수 없어/);
  },
};

/** 저장하지 않고 떠난 임시 저장본이 있으면 복원·버리기를 묻는다. 그사이 유물이 저장되었으면(버전이 다름) 덮어쓸 수 있다고 알린다. */
export const Draft: StoryObj<typeof meta> = {
  args: { artifact: makeArtifactFixture(1), version: 4 },
  beforeEach: () => {
    const key = `rizer-admin:draft:artifact:${makeArtifactFixture(1).id}`;
    localStorage.setItem(
      key,
      JSON.stringify({ owner: "story", savedAt: Date.UTC(2026, 11, 8, 6, 4), version: 3, values: { title: "임시의 검" } }),
    );
    // 다른 스토리로 넘어가면 지운다.
    return () => localStorage.removeItem(key);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "임시 저장본 복원" }));
    await expect(canvas.getByLabelText("이름")).toHaveValue("임시의 검");
  },
};
