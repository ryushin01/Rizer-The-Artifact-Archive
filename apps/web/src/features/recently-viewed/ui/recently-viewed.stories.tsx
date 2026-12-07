import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { RecentlyViewed } from "./recently-viewed";

const meta = {
  title: "Features/RecentlyViewed",
  component: RecentlyViewed,
  // 스토리마다 이 브라우저의 기록을 미리 넣고, 끝나면 지웁니다.
  beforeEach: () => {
    localStorage.setItem(
      "rizer:recent:ko",
      JSON.stringify([
        { slug: "excalibur", title: "엑스칼리버" },
        { slug: "holy-grail", title: "성배" },
      ]),
    );
    return () => localStorage.removeItem("rizer:recent:ko");
  },
} satisfies Meta<typeof RecentlyViewed>;
export default meta;

type Story = StoryObj<typeof meta>;

/** 최근 본 유물이 링크로 보이고, 기록을 지우면 목록이 사라지며 알림이 남는다. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = await canvas.findByRole("region", { name: "최근 본 유물" });
    await expect(within(region).getByRole("link", { name: "엑스칼리버" })).toHaveAttribute("href", "/artifacts/excalibur");
    await userEvent.click(within(region).getByRole("button", { name: "기록 지우기" }));
    await expect(canvas.queryByRole("region", { name: "최근 본 유물" })).toBeNull();
    await expect(canvas.getByRole("status")).toHaveTextContent("최근 본 유물 기록을 지웠습니다.");
  },
};
