// 사라진 유물 연재의 목록과 한 회를 사용자가 보는 글과 링크로 확인합니다.

import { render as baseRender, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { ThemeProvider } from "styled-components";
import { describe, expect, it } from "vitest";

import { makeArtifactFixture } from "@/entities/artifact";
import { theme } from "@/shared/config";

import { LostList } from "./lost-list";
import { LostStoryView } from "./lost-story-view";

const render = (ui: ReactNode) => baseRender(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
const story = {
  slug: "kusanagi",
  number: 2,
  total: 3,
  title: "바다에 가라앉은 검",
  lead: "천황과 함께 바다에 빠진 검.",
  body: ["첫 문단.", "둘째 문단."],
  trail: [
    { when: "686년", what: "검을 보낸다." },
    { when: "1185년", what: "검이 가라앉는다." },
  ],
  question: "그 검은 가짜였을까요?",
  sources: "『고사기』",
  previous: { slug: "heirloom-seal", title: "불길 속의 옥새" },
  next: undefined,
};

describe("사라진 유물 연재", () => {
  it("목록은 회마다 번호·유물 이름·제목으로 그 회에 잇는다", () => {
    const image = makeArtifactFixture(0).image;
    render(<LostList stories={[{ slug: "kusanagi", title: story.title, lead: story.lead, name: "쿠사나기", image }]} />);
    const link = within(screen.getByRole("list", { name: "연재 목록" })).getByRole("link", { name: /1회 · 쿠사나기/ });
    expect(link).toHaveAttribute("href", "/lost/kusanagi");
  });

  it("한 회는 기록을 차례로 보여 주고, 사진이 대신 쓴 소장품임을 밝힌다", () => {
    const source = {
      institution: "메트로폴리탄 미술관",
      objectTitle: "고분 시대의 칼",
      objectDate: "",
      objectCulture: "",
      objectUrl: "https://example.com",
      license: "CC0-1.0" as const,
    };
    render(<LostStoryView {...story} artifact={{ ...makeArtifactFixture(0), story: "", source }} />);
    const trail = within(screen.getByRole("region", { name: "마지막으로 본 기록" })).getAllByRole("listitem");
    expect(trail.map((item) => item.textContent)).toEqual(["686년검을 보낸다.", "1185년검이 가라앉는다."]);
    expect(screen.getByRole("figure")).toHaveTextContent("사라진 물건이라 사진이 없어");
    // 마지막 회라 다음 회 링크가 없습니다.
    const nearby = within(screen.getByRole("navigation", { name: "앞뒤 회" })).getAllByRole("link");
    expect(nearby).toHaveLength(1);
    expect(nearby[0]).toHaveAttribute("href", "/lost/heirloom-seal");
  });

  it("유물을 읽지 못해도 글은 그대로 읽을 수 있다", () => {
    render(<LostStoryView {...story} artifact={null} />);
    expect(screen.getByText("둘째 문단.")).toBeVisible();
    expect(screen.queryByRole("figure")).toBeNull();
  });
});
