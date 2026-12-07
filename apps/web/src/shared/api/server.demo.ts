// server.ts의 정적 데모용 짝입니다.

import type { ArtifactDetailResponse, ArtifactListResponse, ArtifactQuery, Locale } from "@rizer/domain";

import { snapshotDetail, snapshotList } from "./snapshot-search";

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1)의 server.ts. 관리 화면 없이 빌드 때 저장해 둔 사본(시드 300점)으로 모든 화면을 미리 그립니다.
 * 사본이 곧 데모의 원본이므로 offline 안내를 붙이지 않습니다. 초안 미리보기(draftMode)는 없습니다.
 */
export async function getArtifacts(query: Partial<ArtifactQuery> = {}): Promise<ArtifactListResponse & { offline?: boolean }> {
  return snapshotList(query);
}

// 서버 모드와 같은 모양의 타입입니다(화면 코드가 두 모드에서 같은 타입을 쓰도록).
export type ArtifactDetail = ArtifactDetailResponse & { preview?: boolean; offline?: boolean };

export async function getArtifact(slug: string, locale: Locale = "ko"): Promise<ArtifactDetail | null | "offline"> {
  return snapshotDetail(slug, locale);
}
