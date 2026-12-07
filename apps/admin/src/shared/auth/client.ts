// 브라우저에서 쓰는 로그인·로그아웃입니다.

"use client";

/**
 * 브라우저의 로그인·로그아웃(NextAuth)과 로그인 확인. 서버 모드는 세션 쿠키를 서버가 확인하므로 SessionGate는 하는 일이 없습니다.
 * 정적 데모는 client.demo.ts(브라우저 안의 게스트 세션)를 씁니다.
 */
export { signIn, signOut } from "next-auth/react";

export function SessionGate(): null {
  return null;
}
