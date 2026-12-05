import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GUEST_ACCOUNT } from "@/shared/config";
import { SessionGate, signIn, signOut } from "./client.demo";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

describe("정적 데모의 브라우저 로그인", () => {
  afterEach(() => {
    window.localStorage.clear();
    replace.mockClear();
  });

  it("세션이 없으면 콘솔 화면을 로그인 화면으로 보낸다", async () => {
    render(<SessionGate />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
  });

  it("공개된 게스트 계정으로만 들어오고, 들어온 뒤에는 콘솔 화면에 머문다", async () => {
    expect(await signIn("credentials", { email: "curator@rizer.dev", password: "x", redirect: false })).toMatchObject({
      ok: false,
      error: "CredentialsSignin",
    });
    expect(await signIn("credentials", { ...GUEST_ACCOUNT, redirect: false })).toMatchObject({ ok: true, error: undefined });
    render(<SessionGate />);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(replace).not.toHaveBeenCalled();
  });

  it("로그아웃하면 세션을 지우고 로그인 화면으로 간다", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    await signIn("credentials", { ...GUEST_ACCOUNT, redirect: false });
    await signOut({ callbackUrl: "/login" });
    expect(assign).toHaveBeenCalledWith("/login");
    vi.unstubAllGlobals();
    render(<SessionGate />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
  });
});
