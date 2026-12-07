// 지금 로그인한 사용자를 알려 주는 서버 함수입니다.

import "server-only";

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { getConsoleDb } from "@/db/server";
import type { User } from "@/entities/user";
import { createUserRepository } from "@/server/users/repository";

import { authOptions } from "./options";

/**
 * 로그인한 사용자. 요청마다 한 번만 읽습니다(React의 cache가 같은 요청 안의 두 번째 호출부터는 기억한 결과를 줍니다).
 * 운영 DB가 끊겨 데모 모드면 데모 DB(게스트만 있음)에서 읽습니다. 다른 계정의 세션은 로그인 화면으로 보냅니다.
 * 세션 쿠키를 읽으므로 호출하는 컴포넌트는 <Suspense> 안에 있어야 합니다.
 */
export const getCurrentUser = cache(async (): Promise<User> => {
  // 세션 확인은 요청마다 해야 하므로 미리 렌더링하지 않습니다(Auth.js가 내부에서 난수를 씁니다).
  await connection();
  const session = await getServerSession(authOptions);
  // 세션이 없거나 id가 없으면 로그인 화면으로 보냅니다. redirect는 예외를 던져 여기서 실행을 끝냅니다.
  const id = session?.user?.id;
  if (!id) redirect("/login");
  // 쿠키의 내용을 그대로 믿지 않고, DB에서 계정과 역할을 다시 읽습니다(역할이 바뀌었거나 계정이 지워졌을 수 있습니다).
  const user = await createUserRepository(await getConsoleDb()).get(id);
  if (!user) redirect("/login");
  return user;
});
