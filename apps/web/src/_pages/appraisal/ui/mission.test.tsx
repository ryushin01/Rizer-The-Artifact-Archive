// 감정 미션의 목록과 한 편을 사용자가 보는 글과 버튼으로 확인합니다. 딥줌 사진은 jsdom에서 그릴 수 없어 가짜로 바꿉니다.

import type { Artifact, Region } from "@rizer/domain";
import { act, render as baseRender, screen, waitFor, within } from "@testing-library/react";
import { type ReactNode, type Ref, useImperativeHandle } from "react";
import { ThemeProvider } from "styled-components";
import { afterEach, describe, expect, it, vi } from "vitest";

import { makeArtifactFixture } from "@/entities/artifact";
import { theme } from "@/shared/config";

import { missionOf, MISSIONS } from "../model/missions";
import type { ClueViewerHandle } from "./clue-viewer";
import { MissionList } from "./mission-list";
import { MissionView } from "./mission-view";

// 확대 버튼을 누르면 그 영역이 화면을 채운 것으로 알립니다.
vi.mock("./clue-viewer", () => ({
  ClueViewer: ({ alt, onLook, ref }: { alt: string; onLook: (view: Region) => void; ref: Ref<ClueViewerHandle> }) => {
    useImperativeHandle(ref, () => ({ zoomTo: (region: Region) => onLook(region) }));
    return <div role="img" aria-label={alt} />;
  },
}));

const render = (ui: ReactNode) => baseRender(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
const mission = missionOf("holy-grail")!;
const artifact: Artifact = {
  ...makeArtifactFixture(0, { slug: "holy-grail", title: "성배" }),
  story: "",
  source: {
    institution: "메트로폴리탄 미술관",
    objectTitle: 'The Antioch "Chalice"',
    objectDate: "500–550",
    objectCulture: "Byzantine",
    objectUrl: "https://example.com",
    license: "CC0-1.0",
  },
};

afterEach(() => localStorage.clear());

describe("감정 미션 한 편", () => {
  it("그곳을 확대하면 단서가 드러나고, 바르게 감정하면 까닭과 실제 소장품을 알려 준다", async () => {
    render(<MissionView mission={mission} number={1} artifact={artifact} nextSlug="excalibur" locale="ko" />);
    const clues = within(screen.getByRole("region", { name: "살펴볼 곳" }));
    expect(screen.queryByText(mission.clues[0]!.finding.ko)).toBeNull();
    act(() => clues.getAllByRole("button")[0]!.click());
    expect(clues.getAllByText(new RegExp(mission.clues[0]!.finding.ko.slice(0, 12))).length).toBeGreaterThan(0);
    expect(clues.getByText(`단서 ${mission.clues.length}개 가운데 1개를 찾았습니다.`)).toBeVisible();

    act(() => screen.getByRole("button", { name: "말과 다르다" }).click());
    const result = screen.getByRole("heading", { name: "맞혔습니다" });
    await waitFor(() => expect(result).toHaveFocus());
    expect(screen.getByText(/The Antioch "Chalice"/)).toBeVisible();
    expect(screen.getByRole("link", { name: "다음 의뢰" })).toHaveAttribute("href", "/appraisals/excalibur");

    act(() => screen.getByRole("button", { name: "다시 감정하기" }).click());
    act(() => screen.getByRole("button", { name: "말이 맞다 (진품)" }).click());
    expect(screen.getByRole("heading", { name: "빗나갔습니다" })).toBeVisible();
  });

  it("사진이 없으면 감정할 수 없다고 알린다", () => {
    render(<MissionView mission={mission} number={1} artifact={{ ...artifact, image: null }} locale="ko" />);
    expect(screen.getByRole("alert")).toHaveTextContent("사진을 불러오지 못했습니다");
  });
});

describe("감정 의뢰 목록", () => {
  it("이 브라우저에 남은 감정 결과를 의뢰마다 보여 준다", () => {
    localStorage.setItem("rizer.appraisals", "holy-grail:1,gungnir:0");
    const image = makeArtifactFixture(0).image;
    render(<MissionList locale="ko" missions={MISSIONS.map((item) => ({ ...item, image }))} />);
    expect(screen.getByText(`${MISSIONS.length}건 가운데 2건을 감정했습니다.`)).toBeVisible();
    expect(screen.getByRole("link", { name: /최후의 만찬의 잔/ })).toHaveTextContent("바르게 감정함");
    expect(screen.getByRole("link", { name: /바이킹의 창끝/ })).toHaveTextContent("잘못 감정함");
  });
});
