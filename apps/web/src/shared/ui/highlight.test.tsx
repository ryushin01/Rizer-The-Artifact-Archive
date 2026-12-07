import { render as baseRender, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { ThemeProvider } from "styled-components";
import { describe, expect, it } from "vitest";

import { theme } from "@/shared/config";
import { Highlight } from "./highlight";

const render = (ui: ReactNode) => baseRender(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);

describe("Highlight", () => {
  it("검색어와 맞은 부분을 모두 강조한다(대소문자 무시)", () => {
    const { container } = render(
      <p>
        <Highlight text="Rainbow bridge and a RAINBOW" query="rainbow" />
      </p>,
    );
    const marks = container.querySelectorAll("mark");
    expect([...marks].map((m) => m.textContent)).toEqual(["Rainbow", "RAINBOW"]);
    expect(container.textContent).toBe("Rainbow bridge and a RAINBOW");
  });

  it("검색어의 특수 글자를 글자 그대로 찾는다", () => {
    render(
      <p>
        <Highlight text="천부인(天符印) 세 가지" query="(天" />
      </p>,
    );
    expect(screen.getByText("(天").tagName).toBe("MARK");
  });

  it("검색어가 없으면 글을 그대로 둔다", () => {
    const { container } = render(
      <p>
        <Highlight text="엑스칼리버" query="  " />
      </p>,
    );
    expect(container.querySelector("mark")).toBeNull();
    expect(container.textContent).toBe("엑스칼리버");
  });
});
