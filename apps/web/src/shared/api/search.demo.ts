// search.ts의 정적 데모용 짝입니다. 서버 모드와 "같은 이름·같은 인수"의 함수를 내보내 부르는 쪽 코드는 그대로 둡니다.

import type { ArtifactListResponse, ArtifactQuery } from "@rizer/domain";

import type { ArchiveDispatch, ArchiveRequestOptions } from "./archive";

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1)의 브라우저 검색. 서버(/api/search)가 없으므로 저장해 둔 사본을 처음 검색할 때 받아
 * 서버 모드의 사본 검색과 같은 규칙(snapshot-search.ts)으로 찾습니다. 사본은 이때만 따로 받습니다(첫 화면 번들에 넣지 않음).
 * 쓰지 않는 인수는 이름 앞에 밑줄을 붙여 "일부러 안 쓴다"고 표시합니다.
 */
export async function requestArtifacts(
  _dispatch: ArchiveDispatch,
  query: Partial<ArtifactQuery> = {},
  _options: ArchiveRequestOptions = {},
): Promise<ArtifactListResponse> {
  // 동적 import: 사본(약 2.9MB)이 든 코드를 처음 검색하는 순간에만 내려받습니다.
  const { snapshotList } = await import("./snapshot-search");
  return snapshotList(query);
}
