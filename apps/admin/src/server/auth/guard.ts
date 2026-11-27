import "server-only";

import { canEdit, type User } from "@/entities/user";

import { getDbMode } from "@/db/server";

import { getCurrentUser } from "./current-user";

/**
 * 편집 권한 확인. 게스트이거나 운영 DB가 끊긴 데모 모드면 null을 돌려준다(액션이 안내 문구로 응답한다).
 * 데모 DB에는 큐레이터가 없지만, 데모 DB에 쓰는 일이 없도록 모드도 직접 본다.
 */
export async function getEditor(): Promise<User | null> {
  if ((await getDbMode()) === "demo") return null;
  const user = await getCurrentUser();
  return canEdit(user) ? user : null;
}
