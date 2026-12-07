// 로그인 확인(이메일·비밀번호)입니다.

import { compare } from "bcryptjs";

import type { Database } from "@/db/index";
import type { User } from "@/entities/user";
import { createUserRepository } from "@/server/users/repository";

import { createLoginAttemptRepository } from "./login-attempts";

/**
 * 없는 계정에도 비교를 한 번 해서, 응답 시간으로 계정이 있는지 알 수 없게 합니다.
 * 비교에만 쓰는 임의 문자열의 해시(cost 10)입니다. 서버가 켜질 때마다 만들지 않도록 미리 만들어 둡니다.
 */
const DUMMY_HASH = "$2b$10$JnjKYsfg0psG8ltdpVLOyuQmiC0/AKM21/H4AVOqev7D0Sv/SqkBC";

// 성공이면 사용자, 실패면 이유. `ok`의 값으로 어느 쪽인지 갈리는 타입(판별 유니언)이라, `if (result.ok)` 안에서는 user를 바로 쓸 수 있습니다.
export type LoginResult = { ok: true; user: User } | { ok: false; reason: "invalid" | "locked" };

/**
 * 이메일·비밀번호 확인과 연속 실패 잠금.
 * 게스트 계정은 비밀번호를 로그인 화면에 공개한 읽기 전용 계정이라 잠그지 않습니다. 잠그면 누구든 틀린 비밀번호를
 * 다섯 번 보내 모든 방문자의 "게스트로 둘러보기"를 15분씩 막을 수 있고, 잠금이 지키는 비밀도 없습니다.
 */
export async function authenticate(db: Database, email: string, password: string, now = new Date()): Promise<LoginResult> {
  const found = await createUserRepository(db).findForLogin(email);
  if (found?.user.role === "guest") {
    return (await compare(password, found.passwordHash)) ? { ok: true, user: found.user } : { ok: false, reason: "invalid" };
  }

  const attempts = createLoginAttemptRepository(db);
  // 잠겨 있으면 비밀번호를 확인하지 않고 거절합니다.
  if (await attempts.lockedUntil(email, now)) return { ok: false, reason: "locked" };
  // bcrypt의 compare는 입력한 비밀번호를 같은 방법으로 해시해 저장된 해시와 견줍니다. 계정이 없어도 가짜 해시와 비교해 걸리는 시간을 맞춥니다.
  const ok = await compare(password, found?.passwordHash ?? DUMMY_HASH);
  // 실패를 기록하고, 이번 실패로 잠겼으면 "locked", 아니면 "invalid"
  if (!found || !ok) return { ok: false, reason: (await attempts.recordFailure(email, now)) ? "locked" : "invalid" };
  // 성공하면 실패 기록을 지웁니다.
  await attempts.recordSuccess(email);
  return { ok: true, user: found.user };
}
