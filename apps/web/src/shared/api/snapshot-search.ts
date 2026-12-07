import {
  type ArtifactDetailResponse,
  type ArtifactListResponse,
  type ArtifactQuery,
  type ArtifactSummary,
  artifactDetailResponseSchema,
  artifactSchema,
  artifactSummarySchema,
  type Locale,
} from "@rizer/domain";

/**
 * 관리 화면(공개 API)이 꺼졌거나 DB에 닿지 않을 때 대신 보여 줄 공개 유물 사본(시드 300점, 한국어·영어).
 * `pnpm --filter @rizer/web snapshot`이 만든 snapshot/archive-snapshot.json을 처음 쓸 때만 읽는다(약 2.9MB).
 * 서버 모드는 snapshot.ts(서버 전용)로만 읽고, 정적 데모는 빌드와 브라우저 검색(search.demo.ts)이 함께 읽는다.
 * 이미지는 이 사이트의 정적 타일(/tiles/…)을 가리키므로 외부 연결 없이 모두 보인다.
 * STATIC_TILES_URL이 있으면(정적 데모: 타일을 따로 낸 사이트) 그 주소를 앞에 붙인다.
 */
// 상세의 관련 유물은 사본 크기를 줄이려고 슬러그만 담았다.
const detailSchema = artifactDetailResponseSchema.extend({ related: artifactSchema.shape.slug.array() });
type SnapshotDetail = ReturnType<typeof detailSchema.parse>;
type LocaleSnapshot = { list: ArtifactSummary[]; bySlug: Map<string, ArtifactSummary>; details: Map<string, SnapshotDetail> };

let loaded: Promise<Record<Locale, LocaleSnapshot>> | undefined;

function load(): Promise<Record<Locale, LocaleSnapshot>> {
  loaded ??= import("./snapshot/archive-snapshot.json").then(({ default: json }) => {
    const tiles = (process.env.STATIC_TILES_URL ?? "").replace(/\/$/, "");
    const raw: typeof json = tiles ? JSON.parse(JSON.stringify(json).replaceAll('"/tiles/', `"${tiles}/tiles/`)) : json;
    const read = (locale: Locale): LocaleSnapshot => {
      const list = artifactSummarySchema.array().parse(raw[locale].list);
      return {
        list,
        bySlug: new Map(list.map((item) => [item.slug, item])),
        details: new Map(Object.entries(raw[locale].details).map(([slug, detail]) => [slug, detailSchema.parse(detail)])),
      };
    };
    return { ko: read("ko"), en: read("en") };
  });
  return loaded;
}

const contains = (value: string, q: string) => value.toLocaleLowerCase().includes(q);

/** 관리 화면의 검색과 같은 순서: 이름·원어가 맞은 유물, 소유자·요약이 맞은 유물, 나머지 */
function relevance(item: ArtifactSummary, q: string): number {
  if (contains(item.title, q) || contains(item.titleOriginal, q)) return 0;
  if (contains(item.owner, q) || contains(item.summary, q)) return 1;
  return 2;
}

const ORDER: Record<ArtifactQuery["sort"], (a: ArtifactSummary, b: ArtifactSummary) => number> = {
  // 사본의 목록은 관리 화면의 기본 순서(추천)대로 저장되어 있다.
  featured: () => 0,
  oldest: (a, b) => a.recordYear - b.recordYear || a.title.localeCompare(b.title),
  newest: (a, b) => b.recordYear - a.recordYear || a.title.localeCompare(b.title),
  title: (a, b) => a.title.localeCompare(b.title),
};

/** 사본에서 공개 유물 목록. 검색은 이름·원어·소유자·요약·본문·주석에서 찾는다. */
export async function snapshotList(query: Partial<ArtifactQuery> = {}): Promise<ArtifactListResponse> {
  const { list, details } = (await load())[query.locale ?? "ko"];
  const q = query.q?.toLocaleLowerCase();
  const matches = (item: ArtifactSummary) => {
    if (query.gallery && item.gallery !== query.gallery) return false;
    if (query.kind && item.kind !== query.kind) return false;
    if (!q) return true;
    const detail = details.get(item.slug);
    return (
      relevance(item, q) < 2 ||
      (detail !== undefined &&
        (contains(detail.artifact.story, q) || detail.annotations.some((a) => contains(a.title, q) || contains(a.body, q))))
    );
  };
  const order = ORDER[query.sort ?? "featured"];
  const sorted = list
    .filter(matches)
    .map((item, index) => ({ item, index }))
    .toSorted((a, b) => (q ? relevance(a.item, q) - relevance(b.item, q) : 0) || order(a.item, b.item) || a.index - b.index)
    .map(({ item }) => item);
  const offset = query.offset ?? 0;
  const page = query.limit ? sorted.slice(offset, offset + query.limit) : sorted.slice(offset);
  return { items: q ? page.map((item) => withMatchedNote(item, details.get(item.slug), q)) : page, total: sorted.length };
}

/**
 * 관리 화면의 검색(withMatchedNotes)과 같이, 이름이 아니라 주석에서 맞은 유물에 그 주석(투어 번호·제목)을 붙인다.
 * 카드가 그 주석으로 바로 연다(?note=N). 사본의 주석은 화면 순서(영어판은 번역)로 저장되어 있다.
 */
function withMatchedNote(item: ArtifactSummary, detail: SnapshotDetail | undefined, q: string): ArtifactSummary {
  if (!detail || contains(item.title, q) || contains(item.titleOriginal, q)) return item;
  const index = detail.annotations.findIndex((a) => contains(a.title, q) || contains(a.body, q));
  const note = detail.annotations[index];
  return note ? { ...item, matchedNote: { number: index + 1, title: note.title } } : item;
}

/** 사본에서 공개 유물 하나. 사본에 없으면 null. */
export async function snapshotDetail(slug: string, locale: Locale = "ko"): Promise<ArtifactDetailResponse | null> {
  const { bySlug, details } = (await load())[locale];
  const detail = details.get(slug);
  if (!detail) return null;
  return {
    artifact: detail.artifact,
    annotations: detail.annotations,
    related: detail.related.flatMap((related) => bySlug.get(related) ?? []),
  };
}
