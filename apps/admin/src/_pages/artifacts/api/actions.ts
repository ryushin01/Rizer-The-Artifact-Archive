// 유물 목록 화면의 서버 액션입니다. 표에서 고른 유물 여러 점을 한 번에 공개하거나 비공개로 바꿉니다.

"use server";

import { artifactStatusSchema } from "@rizer/domain";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getDb } from "@/db/server";
import { READ_ONLY_MESSAGE } from "@/entities/user";
import { createArtifactRepository } from "@/server/artifacts/repository";
import { getEditor } from "@/server/auth/guard";
import { notifyWeb } from "@/server/revalidate";
import { type ActionResult, withWebNotice } from "@/shared/lib/form";

/** 한 번에 바꿀 수 있는 최대 수(목록 한 쪽은 30점). 요청을 지나치게 키우지 못하게 막습니다. */
const MAX_IDS = 100;

/** 일괄 전환 폼이 보내는 값: 고른 유물 id들(같은 이름 ids가 여러 개)과 바꿀 상태(누른 버튼의 status) */
const bulkSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(MAX_IDS),
  status: artifactStatusSchema,
});

/**
 * 고른 유물의 공개 상태를 한 번에 바꿉니다. 폼의 action에 그대로 넘기는 모양(FormData)입니다.
 * - 이미지가 없는 유물은 공개할 수 없어 건너뛰고, 건너뛴 수를 안내에 붙입니다(하나씩 바꿀 때와 같은 규칙).
 * - 이미 그 상태인 유물은 건드리지 않습니다(수정일이 괜히 바뀌지 않게).
 * - 바뀐 유물의 공개 사이트 화면만 다시 만들라고 알립니다.
 */
export async function setStatusesAction(formData: FormData): Promise<ActionResult> {
  // 편집 권한이 없는 계정(게스트)은 아무것도 바꾸지 않고 읽기 전용 안내로 답합니다.
  if (!(await getEditor())) return { ok: false, message: READ_ONLY_MESSAGE };
  // 같은 이름 ids는 getAll로 배열로 받고, 누른 버튼의 status와 함께 검증합니다.
  const parsed = bulkSchema.safeParse({ ids: formData.getAll("ids"), status: formData.get("status") });
  // 고른 것이 없거나 값이 이상하면 다시 고르라고 알립니다.
  if (!parsed.success) return { ok: false, message: "바꿀 유물을 먼저 고르세요." };
  const { ids, status } = parsed.data;
  const repo = createArtifactRepository(await getDb());
  // 실제로 바뀐 유물의 slug(공개 사이트 알림용)와, 이미지가 없어 건너뛴 수
  const changed: string[] = [];
  let noImage = 0;
  // 중복 id는 한 번만 봅니다. 30점 안팎이라 하나씩 읽어도 충분히 빠릅니다.
  for (const id of new Set(ids)) {
    const current = await repo.get(id);
    // 없는 유물이거나 이미 그 상태면 건너뜁니다.
    if (!current || current.status === status) continue;
    // 이미지가 없는 유물은 공개할 수 없어 세어 두고 건너뜁니다.
    if (status === "published" && !current.image) {
      noImage += 1;
      continue;
    }
    await repo.setStatus(id, status);
    changed.push(current.slug);
  }
  // 바뀐 것이 없으면 까닭을 알립니다(모두 이미 그 상태이거나, 공개하려는데 모두 이미지가 없음).
  if (changed.length === 0) {
    return { ok: false, message: noImage > 0 ? `이미지가 없는 ${noImage}점은 공개할 수 없습니다.` : "고른 유물이 이미 그 상태입니다." };
  }
  // 공개 사이트에 바뀐 유물 화면만 다시 만들라고 알리고, 이 목록 화면도 새로 그립니다.
  const notified = await notifyWeb(changed);
  revalidatePath("/artifacts");
  // 결과 안내: 바뀐 수, 그리고 건너뛴 것이 있으면 그 수를 덧붙입니다.
  const done = status === "published" ? `${changed.length}점을 공개했습니다.` : `${changed.length}점을 비공개로 바꿨습니다.`;
  const skipped = noImage > 0 ? ` 이미지가 없는 ${noImage}점은 건너뛰었습니다.` : "";
  return { ok: true, message: withWebNotice(done + skipped, notified) };
}
