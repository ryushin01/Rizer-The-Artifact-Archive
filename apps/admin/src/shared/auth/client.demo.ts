"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { GUEST_ACCOUNT } from "@/shared/config";

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1)의 client.ts. 서버가 없으므로 로그인은 이 브라우저 안의 세션(localStorage)으로 한다.
 * 들어올 수 있는 계정은 공개된 게스트 계정뿐이다(읽기 전용, 큐레이터 비밀번호는 데모에 넣지 않음).
 */
const SESSION_KEY = "rizer-admin-demo-session";

function hasSession(): boolean {
  try {
    return window.localStorage.getItem(SESSION_KEY) === GUEST_ACCOUNT.email;
  } catch {
    // 저장소를 막은 브라우저는 이 탭에서만 들어온 것으로 본다.
    return sessionFallback;
  }
}

let sessionFallback = false;

function setSession(on: boolean) {
  sessionFallback = on;
  try {
    if (on) window.localStorage.setItem(SESSION_KEY, GUEST_ACCOUNT.email);
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* 위 sessionFallback으로 이어 간다. */
  }
}

type SignInResult = { ok: boolean; status: number; error: string | undefined; url: string | null };

/** NextAuth의 signIn("credentials", …, redirect: false)과 같은 모양으로 답한다. */
export async function signIn(
  _provider: "credentials",
  { email, password }: { email: string; password: string; redirect: false },
): Promise<SignInResult> {
  if (email.trim().toLowerCase() !== GUEST_ACCOUNT.email || password !== GUEST_ACCOUNT.password) {
    return { ok: false, status: 401, error: "CredentialsSignin", url: null };
  }
  setSession(true);
  return { ok: true, status: 200, error: undefined, url: null };
}

export async function signOut({ callbackUrl }: { callbackUrl: string }): Promise<void> {
  setSession(false);
  window.location.assign(callbackUrl);
}

/** 콘솔 화면(빌드 때 게스트로 그림)을 열 때 이 브라우저에 게스트 세션이 없으면 로그인 화면으로 보낸다. */
export function SessionGate(): null {
  const router = useRouter();
  useEffect(() => {
    if (!hasSession()) router.replace("/login");
  }, [router]);
  return null;
}
