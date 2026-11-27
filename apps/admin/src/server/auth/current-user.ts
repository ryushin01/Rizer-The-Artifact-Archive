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
 * 로그인한 사용자. 요청마다 한 번만 읽는다.
 * 운영 DB가 끊겨 데모 모드면 데모 DB(게스트만 있음)에서 읽는다. 다른 계정의 세션은 로그인 화면으로 보낸다.
 * 세션 쿠키를 읽으므로 호출하는 컴포넌트는 <Suspense> 안에 있어야 한다.
 */
export const getCurrentUser = cache(async (): Promise<User> => {
  // 세션 확인은 요청마다 해야 하므로 미리 렌더링하지 않는다(Auth.js가 내부에서 난수를 쓴다).
  await connection();
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) redirect("/login");
  const user = await createUserRepository(await getConsoleDb()).get(id);
  if (!user) redirect("/login");
  return user;
});
