import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ReadOnlyBanner } from "./read-only-banner";

describe("ReadOnlyBanner", () => {
  it("게스트에게는 둘러보기만 된다고 알린다", () => {
    render(<ReadOnlyBanner />);
    expect(screen.getByText("게스트로 둘러보는 중입니다")).toBeVisible();
  });

  it("운영 DB가 끊긴 데모 모드면 사본을 읽기 전용으로 보여 준다고 상태 안내(role=status)로 알린다", () => {
    render(<ReadOnlyBanner offline />);
    expect(screen.getByRole("status")).toHaveTextContent("데이터베이스에 연결할 수 없어 저장해 둔 사본을 읽기 전용으로 보여 줍니다");
  });
});
