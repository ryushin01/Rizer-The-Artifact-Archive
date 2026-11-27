import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { signIn } from "next-auth/react";
import { describe, expect, it, vi } from "vitest";

import { LoginForm } from "./login-form";

vi.mock("next-auth/react", () => ({ signIn: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

const guest = { email: "guest@rizer.dev", password: "guest1234" };

describe("LoginForm", () => {
  it("운영 DB가 끊긴 데모 모드면 큐레이터 로그인을 끄고 이유를 알리며, 게스트로는 들어간다", async () => {
    vi.mocked(signIn).mockResolvedValue({ error: null, status: 200, ok: true, url: "/" });
    render(<LoginForm callbackUrl="/" guest={guest} offline />);
    const login = screen.getByRole("button", { name: "로그인" });
    expect(login).toBeDisabled();
    expect(login).toHaveAccessibleDescription(/큐레이터 로그인은 잠시 쓸 수 없습니다/);
    await userEvent.click(screen.getByRole("button", { name: "게스트로 둘러보기" }));
    expect(signIn).toHaveBeenCalledWith("credentials", { ...guest, redirect: false });
  });

  it("운영 DB가 정상이면 큐레이터 로그인을 쓸 수 있다", () => {
    render(<LoginForm callbackUrl="/" guest={guest} />);
    expect(screen.getByRole("button", { name: "로그인" })).toBeEnabled();
    expect(screen.queryByText(/큐레이터 로그인은 잠시 쓸 수 없습니다/)).not.toBeInTheDocument();
  });
});
