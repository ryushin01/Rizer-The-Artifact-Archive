import type { ArtifactDetailResponse, ArtifactListResponse, ArtifactQuery, Locale } from "@rizer/domain";

import { snapshotDetail, snapshotList } from "./snapshot-search";

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1)의 server.ts. 관리 화면 없이 빌드 때 저장해 둔 사본(시드 300점)으로 모든 화면을 미리 그린다.
 * 사본이 곧 데모의 원본이므로 offline 안내를 붙이지 않는다. 초안 미리보기(draftMode)는 없다.
 */
export async function getArtifacts(query: Partial<ArtifactQuery> = {}): Promise<ArtifactListResponse & { offline?: boolean }> {
  return snapshotList(query);
}

export type ArtifactDetail = ArtifactDetailResponse & { preview?: boolean; offline?: boolean };

export async function getArtifact(slug: string, locale: Locale = "ko"): Promise<ArtifactDetail | null | "offline"> {
  return snapshotDetail(slug, locale);
}
