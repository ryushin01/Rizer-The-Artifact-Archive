// current-user.ts의 정적 데모용 짝입니다.

import "server-only";

import type { User } from "@/entities/user";
import { SEED_USERS } from "@/db/seed";

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1)의 current-user.ts. 화면은 빌드 때 게스트로 그립니다.
 * 로그인 확인은 브라우저가 합니다(shared/auth/client.demo.ts의 SessionGate가 세션이 없으면 로그인 화면으로 보냄).
 */
export const getCurrentUser = async (): Promise<User> => SEED_USERS.guest;
