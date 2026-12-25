// 이미지 업로드의 서버 액션들입니다.

"use server";

import { revalidatePath } from "next/cache";

import { getDb } from "@/db/server";
import { READ_ONLY_MESSAGE } from "@/entities/user";
import { createArtifactRepository } from "@/server/artifacts/repository";
import { getEditor } from "@/server/auth/guard";
import { ACCEPTED_TYPES, extensionOf, imageErrorMessage, MAX_UPLOAD_BYTES, originalKey, tileAndUpload } from "@/server/images/process";
import { notifyWeb } from "@/server/revalidate";
import { getStorage } from "@/server/storage";
import { type ActionResult, withWebNotice } from "@/shared/lib/form";

// 한도보다 큰 원본에 보이는 안내(신청할 때와, 올라온 실제 크기를 다시 볼 때 같이 씁니다)
const TOO_LARGE_MESSAGE = "80MB보다 큰 원본은 pnpm tiles 명령으로 잘라 올려 주세요.";

// 업로드 방법을 알려 주는 답: 서명된 주소로 직접 올리기(presigned), 어드민 라우트로 올리기(direct), 또는 거절
export type UploadTicket =
  { ok: true; mode: "presigned"; url: string; key: string } | { ok: true; mode: "direct"; url: string } | { ok: false; message: string };

/**
 * 업로드 방법을 정합니다.
 * - 운영(R2): 브라우저가 서명된 주소로 원본을 직접 올립니다. 서버리스 함수의 요청 크기 제한(4.5MB)을 피합니다.
 * - 개발(로컬): 어드민의 업로드 라우트로 올립니다.
 */
export async function requestUploadAction(id: string, contentType: string, size: number): Promise<UploadTicket> {
  if (!(await getEditor())) return { ok: false, message: READ_ONLY_MESSAGE };
  if (!(ACCEPTED_TYPES as readonly string[]).includes(contentType)) {
    return { ok: false, message: "JPG, PNG, WebP, TIFF 이미지만 올릴 수 있습니다." };
  }
  if (size > MAX_UPLOAD_BYTES) {
    return { ok: false, message: TOO_LARGE_MESSAGE };
  }
  if (!(await createArtifactRepository(await getDb()).get(id))) return { ok: false, message: "유물을 찾을 수 없습니다." };

  const key = originalKey(id, extensionOf(contentType));
  const url = await getStorage().presignUpload(key, contentType);
  return url ? { ok: true, mode: "presigned", url, key } : { ok: true, mode: "direct", url: `/api/artifacts/${id}/image` };
}

/** 서명된 주소로 올린 원본을 타일로 자릅니다. */
export async function processUploadAction(id: string, key: string): Promise<ActionResult> {
  if (!(await getEditor())) return { ok: false, message: READ_ONLY_MESSAGE };
  const repo = createArtifactRepository(await getDb());
  const artifact = await repo.get(id);
  if (!artifact) return { ok: false, message: "유물을 찾을 수 없습니다." };
  // 브라우저가 보낸 키를 그대로 믿지 않습니다. 이 유물의 원본 자리가 아니면 거절합니다.
  if (!key.startsWith(`artifacts/${id}/original.`)) return { ok: false, message: "잘못된 업로드입니다." };

  const storage = getStorage();
  // 서명된 주소로는 신청한 크기와 다른 파일도 올릴 수 있어, 원본을 메모리로 받기 전에 실제 크기부터 봅니다.
  if (((await storage.size(key)) ?? 0) > MAX_UPLOAD_BYTES) return { ok: false, message: TOO_LARGE_MESSAGE };
  const body = await storage.get(key);
  if (!body) return { ok: false, message: "올린 원본을 찾지 못했습니다. 다시 올려 주세요." };
  // 크기를 본 뒤 파일이 바뀌었거나 크기를 알 수 없었을 때를 위해 받아 온 크기도 봅니다(한도를 넘으면 자르지 않음).
  if (body.length > MAX_UPLOAD_BYTES) return { ok: false, message: TOO_LARGE_MESSAGE };
  let image;
  try {
    image = await tileAndUpload(storage, id, { key, body }, artifact.image);
  } catch (error) {
    // 손상된 파일, 너무 큰 이미지는 안내를 돌려줍니다(로컬 업로드 라우트와 같습니다). 스토리지 업로드 실패 등은
    // 이미지를 탓하지 않도록 그대로 던져, 화면이 "다시 시도해 주세요"를 보이게 합니다.
    const message = imageErrorMessage(error);
    if (!message) throw error;
    console.error("[upload] 타일링 실패", error);
    return { ok: false, message };
  }
  await repo.setImage(id, image);
  const notified = await notifyWeb([artifact.slug]);
  revalidatePath(`/artifacts/${id}`);
  return { ok: true, message: withWebNotice(`타일 ${image.tileCount.toLocaleString("ko-KR")}개를 만들었습니다.`, notified) };
}
