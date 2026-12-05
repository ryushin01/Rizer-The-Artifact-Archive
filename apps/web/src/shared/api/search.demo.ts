import type { ArtifactListResponse, ArtifactQuery } from "@rizer/domain";

import type { ArchiveDispatch, ArchiveRequestOptions } from "./archive";

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1)의 브라우저 검색. 서버(/api/search)가 없으므로 저장해 둔 사본을 처음 검색할 때 받아
 * 서버 모드의 사본 검색과 같은 규칙(snapshot-search.ts)으로 찾는다. 사본은 이때만 따로 받는다(첫 화면 번들에 넣지 않음).
 */
export async function requestArtifacts(
  _dispatch: ArchiveDispatch,
  query: Partial<ArtifactQuery> = {},
  _options: ArchiveRequestOptions = {},
): Promise<ArtifactListResponse> {
  const { snapshotList } = await import("./snapshot-search");
  return snapshotList(query);
}
