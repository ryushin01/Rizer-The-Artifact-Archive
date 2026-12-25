// 주석 저장의 서버 액션입니다.

"use server";

import { revalidatePath } from "next/cache";

import { getDb } from "@/db/server";
import { annotationListSchema } from "@/entities/artifact/index.server";
import { READ_ONLY_MESSAGE } from "@/entities/user";
import { createArtifactRepository } from "@/server/artifacts/repository";
import { getEditor } from "@/server/auth/guard";
import { notifyWeb } from "@/server/revalidate";
import { type ActionResult, CONFLICT_MESSAGE, expectedVersion, MISSING_VERSION_MESSAGE, withWebNotice } from "@/shared/lib/form";

/**
 * 주석 목록 저장. 편집기의 전체 목록으로 바꿉니다.
 * version은 편집기가 읽은 주석 목록의 버전입니다. 그 뒤에 다른 곳이 저장했으면 덮어쓰지 않습니다(낙관적 잠금).
 * 저장하면 새 버전을 돌려줘 다음 저장의 기준으로 쓰게 합니다. 버전이 없으면 잠금을 건너뛰지 않도록 저장하지 않습니다.
 * list의 타입이 unknown인 까닭: 브라우저가 보낸 값은 무엇이든 될 수 있어, 스키마로 확인하기 전에는 믿지 않습니다.
 */
export async function saveAnnotationsAction(id: string, list: unknown, version: number): Promise<ActionResult & { version?: number }> {
  if (!(await getEditor())) return { ok: false, message: READ_ONLY_MESSAGE };
  const expected = expectedVersion(version);
  if (expected === undefined) return { ok: false, message: MISSING_VERSION_MESSAGE };
  const parsed = annotationListSchema.safeParse(list);
  if (!parsed.success) {
    // 첫 오류를 "2번째 주석: …"처럼 몇 번째인지와 함께 알립니다(path의 첫 값이 목록에서의 위치입니다).
    const first = parsed.error.issues[0];
    const index = typeof first?.path[0] === "number" ? `${first.path[0] + 1}번째 주석: ` : "";
    return { ok: false, message: `${index}${first?.message ?? "주석을 확인해 주세요."}` };
  }
  const repo = createArtifactRepository(await getDb());
  const artifact = await repo.get(id);
  if (!artifact) return { ok: false, message: "유물을 찾을 수 없습니다." };

  // 영역이 이미지 밖으로 나가지 않게 자릅니다(편집기에서 끝까지 끌면 소수점 오차가 생깁니다).
  const clamped = parsed.data.map((a, order) => {
    const x = Math.max(0, Math.min(a.region.x, 100));
    const y = Math.max(0, Math.min(a.region.y, 100));
    return { ...a, order, region: { x, y, w: Math.min(a.region.w, 100 - x), h: Math.min(a.region.h, 100 - y) } };
  });
  const saved = await repo.replaceAnnotations(id, clamped, new Date(), expected);
  if (saved === null) return { ok: false, message: CONFLICT_MESSAGE };
  const notified = await notifyWeb([artifact.slug]);
  revalidatePath(`/artifacts/${id}/annotations`);
  return { ok: true, message: withWebNotice(`주석 ${clamped.length}개를 저장했습니다.`, notified), version: saved };
}
