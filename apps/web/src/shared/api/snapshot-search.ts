// 저장해 둔 유물 사본에서 목록·검색·상세를 답하는 코드입니다.

import {
  type ArtifactDetailResponse,
  type ArtifactListResponse,
  type ArtifactQuery,
  type ArtifactSummary,
  artifactDetailResponseSchema,
  artifactSchema,
  artifactSummarySchema,
  inEra,
  type Locale,
} from "@rizer/domain";

/**
 * 관리 화면(공개 API)이 꺼졌거나 DB에 닿지 않을 때 대신 보여 줄 공개 유물 사본(시드 300점, 한국어·영어).
 * `pnpm --filter @rizer/web snapshot`이 만든 snapshot/archive-snapshot.json을 처음 쓸 때만 읽습니다(약 2.9MB).
 * 서버 모드는 snapshot.ts(서버 전용)로만 읽고, 정적 데모는 빌드와 브라우저 검색(search.demo.ts)이 함께 읽습니다.
 * 이미지는 이 사이트의 정적 타일(/tiles/…)을 가리키므로 외부 연결 없이 모두 보입니다.
 * STATIC_TILES_URL이 있으면(정적 데모: 타일을 따로 낸 사이트) 그 주소를 앞에 붙입니다.
 *
 * 상세의 관련 유물은 사본 크기를 줄이려고 슬러그만 담았습니다. 그래서 스키마의 related를 "슬러그의 배열"로 바꿔 씁니다.
 */
const detailSchema = artifactDetailResponseSchema.extend({ related: artifactSchema.shape.slug.array() });
// 스키마가 검증해 돌려주는 값의 타입을 그대로 씁니다.
type SnapshotDetail = ReturnType<typeof detailSchema.parse>;
// 언어 하나의 사본: 목록, 슬러그로 바로 찾는 Map, 슬러그 → 상세의 Map. Map은 키로 값을 한 번에 찾습니다(배열을 처음부터 훑지 않음).
type LocaleSnapshot = { list: ArtifactSummary[]; bySlug: Map<string, ArtifactSummary>; details: Map<string, SnapshotDetail> };

// 읽기를 시작한 약속을 기억해 둡니다. 동시에 여러 번 불려도 파일은 한 번만 읽고 검증합니다.
let loaded: Promise<Record<Locale, LocaleSnapshot>> | undefined;

function load(): Promise<Record<Locale, LocaleSnapshot>> {
  // `??=`는 왼쪽이 비어 있을 때(null·undefined)만 오른쪽을 넣습니다. 처음 부를 때만 사본을 읽기 시작합니다.
  loaded ??= import("./snapshot/archive-snapshot.json").then(({ default: json }) => {
    // 타일을 따로 낸 사이트가 있으면 사본 안의 "/tiles/" 주소 앞에 그 주소를 붙입니다(JSON을 글자로 바꿔 한 번에 바꾼 뒤 다시 읽습니다).
    const tiles = (process.env.STATIC_TILES_URL ?? "").replace(/\/$/, "");
    const raw: typeof json = tiles ? JSON.parse(JSON.stringify(json).replaceAll('"/tiles/', `"${tiles}/tiles/`)) : json;
    // 언어 하나를 읽어 검증합니다. 사본도 "바깥에서 온 데이터"이므로 Zod로 모양을 확인합니다.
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

// 대소문자를 가리지 않는 "들어 있는지" 비교. q는 미리 소문자로 바꿔 넘깁니다.
const contains = (value: string, q: string) => value.toLocaleLowerCase().includes(q);

/** 관리 화면의 검색과 같은 순서: 이름·원어가 맞은 유물(0), 소유자·요약이 맞은 유물(1), 나머지(2) */
function relevance(item: ArtifactSummary, q: string): number {
  if (contains(item.title, q) || contains(item.titleOriginal, q)) return 0;
  if (contains(item.owner, q) || contains(item.summary, q)) return 1;
  return 2;
}

// 정렬 방법마다의 비교 함수입니다. 비교 함수는 음수면 a가 앞, 양수면 b가 앞, 0이면 같다는 뜻입니다.
// `a - b || 다음 기준`: 앞의 차이가 0(같음)일 때만 다음 기준으로 비교합니다.
const ORDER: Record<ArtifactQuery["sort"], (a: ArtifactSummary, b: ArtifactSummary) => number> = {
  // 사본의 목록은 관리 화면의 기본 순서(추천)대로 저장되어 있어 순서를 바꾸지 않습니다.
  featured: () => 0,
  oldest: (a, b) => a.recordYear - b.recordYear || a.title.localeCompare(b.title),
  newest: (a, b) => b.recordYear - a.recordYear || a.title.localeCompare(b.title),
  title: (a, b) => a.title.localeCompare(b.title),
};

/** 사본에서 공개 유물 목록. 검색은 이름·원어·소유자·요약·본문·주석에서 찾습니다. */
export async function snapshotList(query: Partial<ArtifactQuery> = {}): Promise<ArtifactListResponse> {
  const { list, details } = (await load())[query.locale ?? "ko"];
  const q = query.q?.toLocaleLowerCase();
  // 유물 하나가 조건(전시실·종류·시대·검색어)에 맞는지
  const matches = (item: ArtifactSummary) => {
    if (query.gallery && item.gallery !== query.gallery) return false;
    if (query.kind && item.kind !== query.kind) return false;
    // 시대: 처음 기록된 해가 그 시대 안에 드는지(관리 화면의 DB 조건과 같은 범위, @rizer/domain의 inEra)
    if (query.era && !inEra(item.recordYear, query.era)) return false;
    if (!q) return true;
    // 목록에는 본문과 주석이 없으므로 상세에서 찾아봅니다.
    const detail = details.get(item.slug);
    return (
      relevance(item, q) < 2 ||
      (detail !== undefined &&
        (contains(detail.artifact.story, q) || detail.annotations.some((a) => contains(a.title, q) || contains(a.body, q))))
    );
  };
  const order = ORDER[query.sort ?? "featured"];
  // 거르고 → 원래 순서 번호를 붙이고 → 정렬하고 → 번호를 떼어 냅니다.
  // 검색어가 있으면 관련도가 먼저이고, 그다음 고른 정렬, 마지막으로 원래 순서(index)입니다.
  const sorted = list
    .filter(matches)
    .map((item, index) => ({ item, index }))
    .toSorted((a, b) => (q ? relevance(a.item, q) - relevance(b.item, q) : 0) || order(a.item, b.item) || a.index - b.index)
    .map(({ item }) => item);
  // "더 보기"를 위한 자르기: offset부터 limit개
  const offset = query.offset ?? 0;
  const page = query.limit ? sorted.slice(offset, offset + query.limit) : sorted.slice(offset);
  // 검색했을 때만 "어느 주석에서 맞았는지"를 붙입니다. total은 자르기 전의 전체 개수입니다.
  return { items: q ? page.map((item) => withMatchedNote(item, details.get(item.slug), q)) : page, total: sorted.length };
}

/**
 * 관리 화면의 검색(withMatchedNotes)과 같이, 이름이 아니라 주석에서 맞은 유물에 그 주석(투어 번호·제목)을 붙입니다.
 * 카드가 그 주석으로 바로 엽니다(?note=N). 사본의 주석은 화면 순서(영어판은 번역)로 저장되어 있습니다.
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
    // 관련 유물의 슬러그를 목록의 요약으로 바꿉니다. flatMap에서 빈 배열을 돌려주면 그 항목은 결과에서 빠집니다(사본에 없는 슬러그).
    related: detail.related.flatMap((related) => bySlug.get(related) ?? []),
  };
}
