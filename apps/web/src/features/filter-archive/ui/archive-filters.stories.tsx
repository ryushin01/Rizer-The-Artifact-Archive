import type { ArtifactListResponse } from "@rizer/domain";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { ArchiveFilters } from "./archive-filters";

const meta = {
  title: "Features/ArchiveFilters",
  component: ArchiveFilters,
  parameters: {
    store: { archive: { query: { sort: "featured" }, items: [], total: 16, status: "idle", error: null, more: "idle" } },
  },
  // 조건을 고르면 아카이브 사가가 검색 API를 부른다. Storybook에는 그 API가 없으므로(배포본에서는 404) 빈 결과로 흉내 낸다.
  beforeEach: () => {
    const original = window.fetch;
    const mock: typeof window.fetch = async (input, init) => {
      // RTK Query(fetchBaseQuery)는 Request 객체로 부른다. 다른 창의 Request여도 되도록 모양으로 주소를 꺼낸다.
      const url = typeof input === "string" ? input : "url" in input ? input.url : input.href;
      if (url.includes("/api/search")) {
        const body: ArtifactListResponse = { items: [], total: 0 };
        return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
      }
      return original(input, init);
    };
    window.fetch = mock;
    return () => {
      // 다른 스토리가 그 사이에 자기 흉내를 끼웠으면 건드리지 않는다.
      if (window.fetch === mock) window.fetch = original;
    };
  },
} satisfies Meta<typeof ArchiveFilters>;
export default meta;

/** 전시실은 라디오 버튼이라 화살표 키로 고른다. 조건이 생기면 "조건 지우기"가 나타난다. */
export const ChooseGallery: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent("유물 16점");
    await userEvent.click(canvas.getByRole("radio", { name: "북유럽·게르만 신화" }));
    await expect(canvas.getByRole("radio", { name: "북유럽·게르만 신화" })).toBeChecked();
    await expect(canvas.getByRole("button", { name: "조건 지우기" })).toBeVisible();
  },
};
