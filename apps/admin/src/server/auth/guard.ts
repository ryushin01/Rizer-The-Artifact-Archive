// 서버 액션과 업로드 라우트가 쓰는 권한 확인입니다. 화면의 버튼을 숨기는 것만으로는 막을 수 없으므로, 쓰는 요청은 서버에서 다시 확인합니다.

import "server-only";

import { canEdit, type User } from "@/entities/user";

import { getDbMode } from "@/db/server";

import { getCurrentUser } from "./current-user";

/**
 * 편집 권한 확인. 게스트이거나 운영 DB가 끊긴 데모 모드면 null을 돌려줍니다(액션이 안내 문구로 응답합니다).
 * 데모 DB에는 큐레이터가 없지만, 데모 DB에 쓰는 일이 없도록 모드도 직접 봅니다.
 */
export async function getEditor(): Promise<User | null> {
  if ((await getDbMode()) === "demo") return null;
  const user = await getCurrentUser();
  return canEdit(user) ? user : null;
}
