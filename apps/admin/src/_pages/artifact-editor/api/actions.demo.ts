// actions.ts의 정적 데모용 짝입니다.

import type { ArtifactStatus } from "@rizer/domain";

import { READ_ONLY_MESSAGE } from "@/entities/user";
import { type ActionResult, formDataToObject, formError, type FormState } from "@/shared/lib/form";

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1)의 actions.ts. 서버가 없고 들어올 수 있는 계정은 게스트(읽기 전용)뿐이라,
 * 서버 모드에서 게스트가 받는 것과 같은 안내로 답하고 아무것도 바꾸지 않습니다.
 */
export async function saveArtifactAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return formError(formDataToObject(formData), READ_ONLY_MESSAGE);
}

export async function setStatusAction(_id: string, _status: ArtifactStatus): Promise<ActionResult> {
  return { ok: false, message: READ_ONLY_MESSAGE };
}

export async function deleteArtifactAction(_id: string): Promise<ActionResult> {
  return { ok: false, message: READ_ONLY_MESSAGE };
}
