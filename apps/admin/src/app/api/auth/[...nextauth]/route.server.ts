// NextAuth의 라우트입니다(/api/auth/…의 로그인·로그아웃·세션 요청을 모두 받습니다).

import NextAuth from "next-auth";

import { authOptions } from "@/server/auth/options";

// 같은 처리 함수를 GET과 POST로 함께 내보냅니다.
const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
