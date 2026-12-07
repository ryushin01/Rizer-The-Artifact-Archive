// 첫 화면에 넘길 데이터를 "필요한 만큼만" 줄이는 함수들입니다.
// 서버 컴포넌트가 클라이언트 컴포넌트에 넘기는 props는 HTML에 글자로 실려 브라우저로 갑니다. 그래서 쓰지 않는 필드를 빼면 그만큼 페이지가 가벼워집니다.

import { GALLERIES, type ArtifactSummary, type GalleryId } from "@rizer/domain";

/** 연표에 필요한 필드만. `Pick<타입, "a" | "b">`는 그 타입에서 고른 속성만 남긴 타입입니다. */
export type TimelineItem = Pick<ArtifactSummary, "id" | "slug" | "title" | "recordYear" | "firstRecord" | "gallery">;
/** 전시실 하나의 요약: 유물 수와 앞쪽 몇 점의 이름. 전시실 목록과 지도가 함께 씁니다. */
export type RealmSummary = { id: GalleryId; count: number; names: string[] };

/** 전시실 목록에서 이름을 보여 줄 유물 수. 나머지는 "외 N점"으로 줄입니다. */
export const REALM_NAMES_SHOWN = 4;

/** 유물 요약에서 연표에 쓰는 필드만 꺼냅니다. 인수 자리에서 바로 구조 분해합니다. */
export const toTimelineItem = ({ id, slug, title, recordYear, firstRecord, gallery }: ArtifactSummary): TimelineItem => ({
  id,
  slug,
  title,
  recordYear,
  firstRecord,
  gallery,
});

/**
 * 유물 목록을 전시실별 요약으로 줄입니다. 서버에서 한 번만 세어, 브라우저로 보내는 값이 유물 수(300점)가 아니라 전시실 수(10개)만큼만 되게 합니다.
 * 순서는 전시실 목록(GALLERIES)과 같고, 유물이 없는 전시실도 0점으로 들어갑니다.
 */
export function toRealmSummaries(artifacts: readonly Pick<ArtifactSummary, "title" | "gallery">[]): RealmSummary[] {
  // 전시실 id → 요약. 전시실마다 빈 요약을 먼저 만들어 둡니다. Map은 넣은 순서를 기억합니다.
  const realms = new Map<GalleryId, RealmSummary>(GALLERIES.map(({ id }) => [id, { id, count: 0, names: [] }]));
  // 유물을 한 번만 훑으며 세고, 이름은 정한 수만큼만 담습니다(전시실마다 filter를 돌리면 300점을 열 번 훑게 됩니다).
  for (const { gallery, title } of artifacts) {
    const realm = realms.get(gallery);
    if (!realm) continue;
    realm.count += 1;
    if (realm.names.length < REALM_NAMES_SHOWN) realm.names.push(title);
  }
  // Map의 값들을 배열로 바꿔 돌려줍니다.
  return [...realms.values()];
}
