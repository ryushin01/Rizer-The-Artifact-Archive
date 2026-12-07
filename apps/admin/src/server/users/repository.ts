// 사용자 테이블을 읽는 함수 모음(리포지토리)입니다. DB를 인수로 받아, 운영 DB·데모 DB·테스트 DB 어느 것으로도 만들 수 있습니다.

import { eq } from "drizzle-orm";

import type { Database } from "@/db/index";
import { users } from "@/db/schema";
import type { User } from "@/entities/user";

/** 사용자 리포지토리를 만듭니다. */
export function createUserRepository(db: Database) {
  // 이메일은 앞뒤 공백을 떼고 소문자로 맞춰 비교합니다.
  const key = (email: string) => email.trim().toLowerCase();
  return {
    /** id로 사용자 하나. 비밀번호 해시는 읽지 않습니다(필요한 열만 고릅니다). */
    async get(id: string): Promise<User | null> {
      const [row] = await db
        .select({ id: users.id, email: users.email, name: users.name, role: users.role })
        .from(users)
        .where(eq(users.id, id));
      return row ?? null;
    },

    /** 로그인용: 사용자와 비밀번호 해시를 따로 돌려줍니다. 해시가 사용자 객체에 섞여 화면으로 새지 않게 합니다. */
    async findForLogin(email: string) {
      const [row] = await db
        .select()
        .from(users)
        .where(eq(users.email, key(email)));
      if (!row) return null;
      const { id, name, role, passwordHash } = row;
      // `satisfies User`는 이 객체가 User 모양인지 검사만 하고 타입을 바꾸지는 않습니다(as 단언과 달리 틀리면 오류가 납니다).
      return { user: { id, email: row.email, name, role } satisfies User, passwordHash };
    },
  };
}
