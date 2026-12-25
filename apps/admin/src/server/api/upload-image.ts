// 로컬 스토리지용 업로드 라우트(POST /api/artifacts/[id]/image)의 처리 함수입니다.

import "server-only";

import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

import { getDb } from "@/db/server";
import { READ_ONLY_MESSAGE } from "@/entities/user";
import { createArtifactRepository } from "@/server/artifacts/repository";
import { getEditor } from "@/server/auth/guard";
import { ACCEPTED_TYPES, extensionOf, imageErrorMessage, MAX_UPLOAD_BYTES, originalKey, tileAndUpload } from "@/server/images/process";
import { notifyWeb } from "@/server/revalidate";
import { getStorage } from "@/server/storage";
import { withWebNotice } from "@/shared/lib/form";

/**
 * 로컬 스토리지용 업로드. 원본을 받아 저장하고 바로 타일로 자릅니다.
 * 운영(R2)에서는 브라우저가 서명된 주소로 올리므로 이 라우트를 쓰지 않습니다.
 */
export async function uploadImageHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // 편집 권한이 없으면 403(금지)
  if (!(await getEditor())) return NextResponse.json({ message: READ_ONLY_MESSAGE }, { status: 403 });
  const { id } = await params;
  const repo = createArtifactRepository(await getDb());
  const artifact = await repo.get(id);
  if (!artifact) return NextResponse.json({ message: "유물을 찾을 수 없습니다." }, { status: 404 });

  // 폼에서 파일을 꺼내 형식(415)과 크기(413)를 확인합니다. 브라우저의 확인은 건너뛸 수 있어 서버에서 다시 봅니다.
  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) return NextResponse.json({ message: "파일이 없습니다." }, { status: 400 });
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
    return NextResponse.json({ message: "JPG, PNG, WebP, TIFF 이미지만 올릴 수 있습니다." }, { status: 415 });
  }
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ message: "80MB까지 올릴 수 있습니다." }, { status: 413 });

  // 원본을 먼저 저장한 뒤 타일로 자릅니다.
  const storage = getStorage();
  const key = originalKey(id, extensionOf(file.type));
  const body = Buffer.from(await file.arrayBuffer());
  await storage.put(key, body, file.type);
  try {
    const image = await tileAndUpload(storage, id, { key, body }, artifact.image);
    await repo.setImage(id, image);
    // 공개 사이트의 캐시를 비우고, 관리 화면의 이 유물 화면도 다시 그리게 합니다.
    const notified = await notifyWeb([artifact.slug]);
    revalidatePath(`/artifacts/${id}`);
    return NextResponse.json({ message: withWebNotice(`타일 ${image.tileCount.toLocaleString("ko-KR")}개를 만들었습니다.`, notified) });
  } catch (error) {
    console.error("[upload] 타일링 실패", error);
    const message = imageErrorMessage(error);
    // 이미지 자체의 문제면 422(처리할 수 없는 내용)와 안내
    if (message) return NextResponse.json({ message }, { status: 422 });
    // 이미지가 아니라 저장·파일 처리의 실패입니다. 이미지를 탓하지 않고 다시 시도하라고 합니다.
    return NextResponse.json({ message: "업로드한 이미지를 처리하지 못했습니다. 잠시 후 다시 시도해 주세요." }, { status: 500 });
  }
}
