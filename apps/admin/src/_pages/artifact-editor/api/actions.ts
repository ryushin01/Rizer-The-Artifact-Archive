// 유물 편집의 서버 액션들입니다. 맨 위의 "use server"는 이 파일의 함수들이 서버에서만 실행되고, 브라우저는 요청으로 부른다는 표시입니다.

"use server";

import type { ArtifactStatus } from "@rizer/domain";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getDb } from "@/db/server";
import { artifactFormSchema } from "@/entities/artifact/index.server";
import { READ_ONLY_MESSAGE } from "@/entities/user";
import { createArtifactRepository } from "@/server/artifacts/repository";
import { getEditor } from "@/server/auth/guard";
import { notifyWeb } from "@/server/revalidate";
import { getStorage } from "@/server/storage";
import {
  type ActionResult,
  CONFLICT_MESSAGE,
  expectedVersion,
  formDataToObject,
  formError,
  type FormState,
  MISSING_VERSION_MESSAGE,
  withWebNotice,
} from "@/shared/lib/form";

/**
 * 유물 저장. id가 있으면 고치고, 없으면 새로 만든 뒤 편집 화면으로 옮깁니다.
 * 고칠 때는 폼이 읽은 내용 버전(expectedVersion)과 같을 때만 씁니다(낙관적 잠금). 다르면 덮어쓰지 않고 안내합니다.
 * 버전이 없으면 잠금을 건너뛰지 않도록 저장하지 않습니다(화면은 늘 보냅니다).
 */
export async function saveArtifactAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formDataToObject(formData);
  // 서버 액션은 누구나 부를 수 있는 주소와 같습니다. 화면에서 버튼을 숨겼더라도 권한을 여기서 다시 확인합니다.
  if (!(await getEditor())) return formError(values, READ_ONLY_MESSAGE);

  // 폼의 값을 스키마로 검증합니다. 실패하면 칸별 오류와 입력값을 돌려줘 폼이 복원됩니다.
  const parsed = artifactFormSchema.safeParse(values);
  if (!parsed.success) return formError(values, parsed.error);
  const { input, source } = parsed.data;

  const repo = createArtifactRepository(await getDb());
  const id = typeof values.id === "string" && values.id ? values.id : undefined;
  // 주소(slug)는 유물마다 달라야 합니다.
  if (await repo.slugTaken(input.slug, id)) {
    return { status: "error", fieldErrors: { slug: ["이미 쓰고 있는 주소입니다."] }, values };
  }

  if (id) {
    const expected = expectedVersion(values.expectedVersion);
    if (expected === undefined) return formError(values, MISSING_VERSION_MESSAGE);
    const before = await repo.get(id);
    if (!before) return formError(values, "유물을 찾을 수 없습니다. 이미 삭제됐을 수 있습니다.");
    // 합성 이미지의 구성 소장품(parts)은 폼에 없으므로 기존 값을 유지합니다.
    const saved = await repo.update(id, input, { ...source, parts: before.source.parts ?? [] }, new Date(), expected);
    if (!saved) return formError(values, CONFLICT_MESSAGE);
    // 공개 사이트에 캐시를 비우라고 알립니다. 주소를 바꿨으면 옛 주소와 새 주소를 모두 알립니다(Set으로 겹침 제거).
    const notified = await notifyWeb([...new Set([before.slug, input.slug])]);
    revalidatePath("/artifacts");
    return { status: "success", message: withWebNotice(`「${input.title}」을(를) 저장했습니다.`, notified) };
  }

  const newId = await repo.create(input, source);
  await notifyWeb([input.slug]);
  revalidatePath("/artifacts");
  // 새로 만들었으면 편집 화면으로 옮깁니다. redirect는 예외를 던져 함수를 끝내므로 뒤에 return이 없어도 됩니다.
  redirect(`/artifacts/${newId}?created=1`);
}

/** 공개·비공개 전환. 이미지가 없는 유물은 공개할 수 없습니다. */
export async function setStatusAction(id: string, status: ArtifactStatus): Promise<ActionResult> {
  if (!(await getEditor())) return { ok: false, message: READ_ONLY_MESSAGE };
  const repo = createArtifactRepository(await getDb());
  const current = await repo.get(id);
  if (!current) return { ok: false, message: "유물을 찾을 수 없습니다." };
  if (status === "published" && !current.image) {
    return { ok: false, message: "이미지를 올린 뒤에 공개할 수 있습니다." };
  }
  await repo.setStatus(id, status);
  const notified = await notifyWeb([current.slug]);
  revalidatePath("/artifacts");
  revalidatePath(`/artifacts/${id}`);
  return { ok: true, message: withWebNotice(status === "published" ? "공개했습니다." : "비공개로 바꿨습니다.", notified) };
}

/** 삭제. 원본과 타일도 스토리지에서 지웁니다. */
export async function deleteArtifactAction(id: string): Promise<ActionResult> {
  if (!(await getEditor())) return { ok: false, message: READ_ONLY_MESSAGE };
  const removed = await createArtifactRepository(await getDb()).remove(id);
  if (!removed) return { ok: false, message: "유물을 찾을 수 없습니다." };
  await getStorage().removePrefix(`artifacts/${id}`);
  await notifyWeb([removed.slug]);
  revalidatePath("/artifacts");
  redirect("/artifacts?deleted=1");
}
