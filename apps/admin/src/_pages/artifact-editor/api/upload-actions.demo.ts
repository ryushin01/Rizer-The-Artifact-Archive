// upload-actions.ts의 정적 데모용 짝입니다.

import { READ_ONLY_MESSAGE } from "@/entities/user";
import type { ActionResult } from "@/shared/lib/form";

import type { UploadTicket } from "./upload-actions";

/** 정적 데모(NEXT_PUBLIC_DEMO=1)의 upload-actions.ts. 게스트(읽기 전용)만 있으므로 올리지 않고 안내로 답합니다. */
export async function requestUploadAction(_id: string, _contentType: string, _size: number): Promise<UploadTicket> {
  return { ok: false, message: READ_ONLY_MESSAGE };
}

export async function processUploadAction(_id: string, _key: string): Promise<ActionResult> {
  return { ok: false, message: READ_ONLY_MESSAGE };
}
