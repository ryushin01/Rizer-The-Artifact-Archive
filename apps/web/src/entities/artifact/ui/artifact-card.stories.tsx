import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import { ARTIFACT_FIXTURES } from "../model/fixtures";
import { ArtifactCard } from "./artifact-card";

const meta = {
  title: "Entities/ArtifactCard",
  component: ArtifactCard,
  args: { artifact: ARTIFACT_FIXTURES[0]! },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ArtifactCard>;
export default meta;

type Story = StoryObj<typeof meta>;

/** 카드 전체가 링크이고, 링크 이름은 유물 이름이다. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", { name: "엑스칼리버" });
    await expect(link).toHaveAttribute("href", "/artifacts/fixture-0");
    await expect(within(canvasElement).getByRole("img")).toHaveAccessibleName(/막대 모양/);
  },
};

/** 검색어가 주석에서 맞은 결과: 그 주석을 한 줄로 보이고, 링크가 그 주석으로 바로 연다. */
export const MatchedNote: Story = {
  args: { artifact: { ...ARTIFACT_FIXTURES[0]!, matchedNote: { number: 2, title: "십자형 코등이" } } },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", { name: "엑스칼리버" });
    await expect(link).toHaveAttribute("href", "/artifacts/fixture-0?note=2");
    await expect(link).toHaveAccessibleDescription("주석 02 · 십자형 코등이");
  },
};

/** 이미지가 없는 유물 */
export const WithoutImage: Story = {
  args: { artifact: { ...ARTIFACT_FIXTURES[1]!, image: null } },
};

/** 아카이브 검색어와 맞은 부분을 강조한다. 링크 이름은 그대로 유물 이름이다(<mark>는 이름을 바꾸지 않음). */
export const Highlighted: Story = {
  args: { artifact: { ...ARTIFACT_FIXTURES[0]!, matchedNote: { number: 2, title: "십자형 코등이" } }, highlight: "코등이" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link", { name: "엑스칼리버" })).toBeVisible();
    const marks = canvasElement.querySelectorAll("mark");
    await expect([...marks].map((m) => m.textContent)).toContain("코등이");
  },
};
