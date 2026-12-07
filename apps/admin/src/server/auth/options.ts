// NextAuth(Auth.js v4)의 설정입니다.

import "server-only";

import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

import { getConsoleDb } from "@/db/server";

import { authenticate } from "./authenticate";

/**
 * 로그인 설정 (Auth.js v4, 이메일·비밀번호).
 * - 세션은 JWT(쿠키). getCurrentUser가 요청마다 DB에서 계정과 역할을 다시 읽습니다.
 * - 운영에서는 NEXTAUTH_SECRET·NEXTAUTH_URL을 꼭 설정합니다(개발 값은 .env.development).
 * - 운영 DB가 끊기면 읽기 전용 데모 DB로 확인합니다(게스트만 들어올 수 있음, db/server.ts의 getConsoleDb).
 * - 비밀번호 확인과 연속 실패 잠금은 authenticate.ts가 맡습니다.
 */
export const authOptions: NextAuthOptions = {
  // 세션을 DB가 아니라 서명한 쿠키(JWT)에 둡니다. 12시간 뒤 만료됩니다.
  session: { strategy: "jwt", maxAge: 12 * 60 * 60 },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    CredentialsProvider({
      name: "이메일",
      credentials: {
        email: { label: "이메일", type: "email" },
        password: { label: "비밀번호", type: "password" },
      },
      // 로그인 폼이 제출되면 불립니다. 사용자 객체를 돌려주면 로그인 성공, null이면 실패입니다.
      async authorize(credentials) {
        const email = credentials?.email?.trim();
        const password = credentials?.password;
        if (!email || !password) return null;
        const result = await authenticate(await getConsoleDb(), email, password);
        if (result.ok) return { id: result.user.id, name: result.user.name, email: result.user.email };
        // 잠긴 경우는 오류를 던져 로그인 화면이 "잠겼다"는 안내를 띄우게 합니다.
        if (result.reason === "locked") throw new Error("locked");
        return null;
      },
    }),
  ],
  callbacks: {
    // 로그인 직후(user가 있을 때) 토큰에 사용자 id를 넣어 둡니다.
    jwt({ token, user }) {
      if (user) token.uid = user.id;
      return token;
    },
    // 세션을 읽을 때마다 토큰의 id를 세션에 옮깁니다. 타입은 next-auth.d.ts에서 보강했습니다.
    session({ session, token }) {
      if (session.user && typeof token.uid === "string") session.user.id = token.uid;
      return session;
    },
  },
};
