// client.ts의 정적 데모용 짝입니다. NextAuth와 "같은 이름·같은 모양"의 함수를 내보내, 화면 코드는 두 모드에서 그대로 씁니다.

"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { GUEST_ACCOUNT } from "@/shared/config";

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1)의 client.ts. 서버가 없으므로 로그인은 이 브라우저 안의 세션(localStorage)으로 합니다.
 * 들어올 수 있는 계정은 공개된 게스트 계정뿐입니다(읽기 전용, 큐레이터 비밀번호는 데모에 넣지 않음).
 */
const SESSION_KEY = "rizer-admin-demo-session";

/** 이 브라우저에 게스트 세션이 있는지 */
function hasSession(): boolean {
  try {
    return window.localStorage.getItem(SESSION_KEY) === GUEST_ACCOUNT.email;
  } catch {
    // 저장소를 막은 브라우저는 이 탭에서만 들어온 것으로 봅니다.
    return sessionFallback;
  }
}

// 저장소를 못 쓸 때 대신 쓰는 메모리 표시(새로 고치면 사라집니다)
let sessionFallback = false;

/** 세션을 켜거나 끕니다. */
function setSession(on: boolean) {
  sessionFallback = on;
  try {
    if (on) window.localStorage.setItem(SESSION_KEY, GUEST_ACCOUNT.email);
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // 저장하지 못하면 위의 sessionFallback으로 이어 갑니다.
  }
}

// NextAuth의 signIn이 돌려주는 모양
type SignInResult = { ok: boolean; status: number; error: string | undefined; url: string | null };

/** NextAuth의 signIn("credentials", …, redirect: false)과 같은 모양으로 답합니다. 게스트 계정이 아니면 401 */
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

/** 세션을 지우고 주어진 주소로 옮깁니다. */
export async function signOut({ callbackUrl }: { callbackUrl: string }): Promise<void> {
  setSession(false);
  window.location.assign(callbackUrl);
}

/** 콘솔 화면(빌드 때 게스트로 그림)을 열 때 이 브라우저에 게스트 세션이 없으면 로그인 화면으로 보냅니다. 아무것도 그리지 않습니다. */
export function SessionGate(): null {
  const router = useRouter();
  useEffect(() => {
    if (!hasSession()) router.replace("/login");
  }, [router]);
  return null;
}
