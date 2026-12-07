// actions.ts의 정적 데모용 짝입니다.

import { READ_ONLY_MESSAGE } from "@/entities/user";
import type { ActionResult } from "@/shared/lib/form";

/** 정적 데모(NEXT_PUBLIC_DEMO=1)의 actions.ts. 게스트(읽기 전용)만 있으므로 저장하지 않고 안내로 답합니다. */
export async function saveAnnotationsAction(_id: string, _list: unknown, _version: number): Promise<ActionResult & { version?: number }> {
  return { ok: false, message: READ_ONLY_MESSAGE };
}
