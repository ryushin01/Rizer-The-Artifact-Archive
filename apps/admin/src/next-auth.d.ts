// next-auth의 타입에 우리가 쓰는 값을 덧붙이는 선언 파일입니다(모듈 보강). 실행되는 코드는 없습니다.
// 이렇게 알려 두면 `session.user.id`와 `token.uid`를 타입 단언(as) 없이 읽고 쓸 수 있습니다.

import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  // 세션의 사용자에 id를 더합니다. `DefaultSession["user"]`는 next-auth가 원래 주는 모양(name·email·image)입니다.
  interface Session {
    user?: DefaultSession["user"] & { id?: string };
  }
}

declare module "next-auth/jwt" {
  // 쿠키에 담기는 토큰(JWT)에 사용자 id(uid)를 더합니다.
  interface JWT {
    uid?: string;
  }
}
