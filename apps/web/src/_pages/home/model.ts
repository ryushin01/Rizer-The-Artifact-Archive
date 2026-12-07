import { GALLERIES, type ArtifactSummary, type GalleryId } from "@rizer/domain";

/** 연표에 필요한 필드만. 첫 화면은 유물 전체를 싣기 때문에, 클라이언트 컴포넌트에 넘기는 값을 줄인다. */
export type TimelineItem = Pick<ArtifactSummary, "id" | "slug" | "title" | "recordYear" | "firstRecord" | "gallery">;
/** 전시실 하나의 요약: 유물 수와 앞쪽 몇 점의 이름. 전시실 목록과 지도가 함께 쓴다. */
export type RealmSummary = { id: GalleryId; count: number; names: string[] };

/** 전시실 목록에서 이름을 보여 줄 유물 수. 나머지는 "외 N점"으로 줄인다. */
export const REALM_NAMES_SHOWN = 4;

export const toTimelineItem = ({ id, slug, title, recordYear, firstRecord, gallery }: ArtifactSummary): TimelineItem => ({
  id,
  slug,
  title,
  recordYear,
  firstRecord,
  gallery,
});

/**
 * 유물 목록을 전시실별 요약으로 줄인다. 서버에서 한 번만 세어, 브라우저로 보내는 값이 유물 수(300점)가 아니라 전시실 수(10개)만큼만 되게 한다.
 * 순서는 전시실 목록(GALLERIES)과 같고, 유물이 없는 전시실도 0점으로 들어간다.
 */
export function toRealmSummaries(artifacts: readonly Pick<ArtifactSummary, "title" | "gallery">[]): RealmSummary[] {
  const realms = new Map<GalleryId, RealmSummary>(GALLERIES.map(({ id }) => [id, { id, count: 0, names: [] }]));
  for (const { gallery, title } of artifacts) {
    const realm = realms.get(gallery);
    if (!realm) continue;
    realm.count += 1;
    if (realm.names.length < REALM_NAMES_SHOWN) realm.names.push(title);
  }
  return [...realms.values()];
}
