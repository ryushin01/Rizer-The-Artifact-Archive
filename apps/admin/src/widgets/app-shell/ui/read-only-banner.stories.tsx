import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import { ReadOnlyBanner } from "./read-only-banner";

const meta = { title: "Widgets/AppShell/ReadOnlyBanner", component: ReadOnlyBanner } satisfies Meta<typeof ReadOnlyBanner>;
export default meta;

/** 게스트에게 둘러보기만 된다고 알린다. */
export const Default: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/게스트로 둘러보는 중입니다/)).toBeVisible();
  },
};

/** 운영 DB가 끊겨 읽기 전용 데모 모드로 열렸을 때. 화면 전환 없이 알리는 안내(role="status")다. */
export const Offline: StoryObj<typeof meta> = {
  args: { offline: true },
  play: async ({ canvasElement }) => {
    const notice = within(canvasElement).getByRole("status");
    await expect(notice).toHaveTextContent("데이터베이스에 연결할 수 없어 저장해 둔 사본을 읽기 전용으로 보여 줍니다");
  },
};
