import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BrandLogo } from "./brand-logo";

describe("BrandLogo", () => {
  it("이미지 최적화 요청 없이 로고 파일을 그대로 가리킨다", () => {
    render(<BrandLogo alt="Rizer Archive" size={24} />);
    const logo = screen.getByRole("img", { name: "Rizer Archive" });
    expect(logo).toHaveAttribute("src", "/brand/logo.png");
    expect(logo.getAttribute("src")).not.toContain("/_next/image");
  });
});
