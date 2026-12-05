import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeSummaryFixture } from "@/entities/artifact";

import { DemoArtifactList } from "./demo-artifact-list";

let search = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(search) }));

// 이름이 맞은 유물이 요약만 맞은 유물보다 앞에 온다(서버 모드의 검색 순서).
const items = [
  makeSummaryFixture(0, { id: "a", slug: "a", title: "성배의 기사", summary: "", gallery: "arthurian", status: "published" }),
  makeSummaryFixture(1, { id: "b", slug: "b", title: "롱기누스의 창", summary: "성배와 함께 나온다", gallery: "sacred", status: "draft" }),
  makeSummaryFixture(2, { id: "c", slug: "c", title: "묠니르", summary: "", gallery: "norse", status: "published" }),
  makeSummaryFixture(3, { id: "d", slug: "d", title: "성배", summary: "", gallery: "arthurian", status: "published" }),
];
const rowTitles = () =>
  within(screen.getByRole("table"))
    .getAllByRole("link")
    .map((link) => link.textContent);

describe("정적 데모의 유물 목록", () => {
  beforeEach(() => {
    search = "";
  });

  it("조건이 없으면 모든 유물을 보여 준다", () => {
    render(<DemoArtifactList items={items} />);
    expect(screen.getByRole("status")).toHaveTextContent("검색 결과 4점");
    expect(rowTitles()).toEqual(["성배의 기사", "롱기누스의 창", "묠니르", "성배"]);
  });

  it("주소의 검색어로 찾고, 이름이 맞은 유물을 먼저 둔다", () => {
    search = "q=성배";
    render(<DemoArtifactList items={items} />);
    expect(screen.getByRole("status")).toHaveTextContent("검색 결과 3점");
    expect(rowTitles()).toEqual(["성배의 기사", "성배", "롱기누스의 창"]);
    expect(screen.getByRole("searchbox", { name: "검색어" })).toHaveValue("성배");
  });

  it("전시실·상태로 거른다", () => {
    search = "gallery=arthurian&status=published";
    render(<DemoArtifactList items={items} />);
    expect(rowTitles()).toEqual(["성배의 기사", "성배"]);
  });

  it("한 쪽에 30점씩 나누고, 없는 쪽이면 마지막 쪽을 보여 준다", () => {
    const many = Array.from({ length: 31 }, (_, i) => makeSummaryFixture(i, { id: `x${i}`, slug: `x${i}`, title: `유물 ${i}` }));
    search = "page=9";
    render(<DemoArtifactList items={many} />);
    expect(screen.getByRole("status")).toHaveTextContent("검색 결과 31점, 2쪽 중 2쪽");
    expect(rowTitles()).toEqual(["유물 30"]);
  });
});
