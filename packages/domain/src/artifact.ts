// 유물의 모양을 정하는 파일입니다. Zod 스키마 하나에서 "검증"과 "TypeScript 타입"을 함께 얻습니다(z.infer).

import { z } from "zod";

/** 주소에 쓰는 유물 식별자. 소문자·숫자·하이픈만 씁니다. 정규식은 "글자 묶음이 하이픈 하나로 이어진 모양"이라 맨 앞·뒤의 하이픈과 겹친 하이픈을 막습니다. */
export const slugSchema = z
  .string()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "소문자, 숫자, 하이픈(-)만 쓸 수 있습니다.");

// 공개 상태: 비공개(draft) 또는 공개(published). z.infer로 스키마에서 타입을 뽑습니다.
export const artifactStatusSchema = z.enum(["draft", "published"]);
export type ArtifactStatus = z.infer<typeof artifactStatusSchema>;

/**
 * 전시실. 유물이 등장하는 신화·전설권으로 나눕니다.
 * 공개 사이트의 필터와 어드민 선택지가 같은 목록을 씁니다.
 * `as const`로 id가 "arthurian" 같은 글자 그대로의 타입이 됩니다.
 */
export const GALLERIES = [
  { id: "arthurian", label: "아더왕과 기사 전설", labelEn: "Arthurian & Chivalric" },
  { id: "norse", label: "북유럽·게르만 신화", labelEn: "Norse & Germanic" },
  { id: "celtic", label: "켈트 신화", labelEn: "Celtic" },
  { id: "greek", label: "그리스 신화", labelEn: "Greek" },
  { id: "sacred", label: "성서와 성유물", labelEn: "Sacred Relics" },
  { id: "near-east", label: "이집트·중동 전설", labelEn: "Egypt & Near East" },
  { id: "indian", label: "인도 신화", labelEn: "Indian" },
  { id: "chinese", label: "중국 신화와 전설", labelEn: "Chinese" },
  { id: "japanese", label: "일본 신화", labelEn: "Japanese" },
  { id: "korean", label: "한국 신화와 설화", labelEn: "Korean" },
] as const;
// 목록에서 id들만 모은 타입("arthurian" | "norse" | …). 목록에 전시실을 더하면 타입도 따라 늘어납니다.
export type GalleryId = (typeof GALLERIES)[number]["id"];
export const galleryIdSchema = z.enum(GALLERIES.map((g) => g.id) as [GalleryId, ...GalleryId[]]);

/** id로 전시실을 찾습니다. 못 찾으면 첫 전시실을 돌려줘 화면이 깨지지 않게 합니다. */
export function galleryOf(id: GalleryId) {
  return GALLERIES.find((g) => g.id === id) ?? GALLERIES[0];
}

/** 유물 종류 */
export const KINDS = [
  { id: "weapon", label: "무기", labelEn: "Weapon" },
  { id: "armor", label: "방어구", labelEn: "Armor" },
  { id: "vessel", label: "그릇", labelEn: "Vessel" },
  { id: "jewel", label: "장신구", labelEn: "Jewel" },
  { id: "treasure", label: "보물", labelEn: "Treasure" },
  { id: "mount", label: "탈것", labelEn: "Mount" },
  { id: "elixir", label: "영약", labelEn: "Elixir" },
  { id: "book", label: "책과 문서", labelEn: "Book" },
] as const;
export type KindId = (typeof KINDS)[number]["id"];
export const kindIdSchema = z.enum(KINDS.map((k) => k.id) as [KindId, ...KindId[]]);

/** 종류의 한국어 이름(관리 화면용) */
export function kindLabel(id: KindId) {
  return KINDS.find((k) => k.id === id)?.label ?? id;
}

/** 공개 사이트의 언어. 한국어가 기본이고 영어판은 /en 아래에 있습니다. */
export const LOCALES = ["ko", "en"] as const;
export const localeSchema = z.enum(LOCALES);
export type Locale = z.infer<typeof localeSchema>;

/** 언어에 맞는 전시실 이름 */
export const galleryName = (id: GalleryId, locale: Locale) => {
  const gallery = galleryOf(id);
  return locale === "en" ? gallery.labelEn : gallery.label;
};

/** 언어에 맞는 종류 이름 */
export const kindName = (id: KindId, locale: Locale) => {
  const kind = KINDS.find((k) => k.id === id);
  return (locale === "en" ? kind?.labelEn : kind?.label) ?? id;
};

/**
 * 이미지 출처. 전설 속 유물은 실물이 없으므로, 모습이 닮은 실제 박물관 소장품의
 * 공개 도메인(CC0) 사진을 빌려 쓰고, 사진 속 물건이 무엇인지 함께 밝힙니다.
 * 이 스키마는 여러 소장품을 합성한 이미지의 구성 요소 하나입니다. `.default("")`는 값이 없을 때 빈 글자로 채웁니다.
 */
export const sourcePartSchema = z.object({
  objectId: z.string().min(1),
  objectTitle: z.string().min(1),
  objectCulture: z.string().default(""),
  objectDate: z.string().default(""),
  url: z.url(),
  imageUrl: z.url(),
  accessionNumber: z.string().default(""),
  creditLine: z.string().default(""),
});
export type ArtifactSourcePart = z.infer<typeof sourcePartSchema>;

/** 사진 한 장의 출처 */
export const sourceSchema = z.object({
  institution: z.string().min(1),
  objectId: z.string().min(1),
  /** 사진 속 실제 소장품 이름 */
  objectTitle: z.string().min(1),
  /** 실제 소장품의 제작 시기·문화권 */
  objectDate: z.string().default(""),
  objectCulture: z.string().default(""),
  url: z.url(),
  /** 원본 이미지 주소 */
  imageUrl: z.url(),
  license: z.enum(["CC0-1.0"]),
  creditLine: z.string().default(""),
  accessionNumber: z.string().default(""),
  /** 합성 이미지면 구성 소장품들. 비어 있으면 사진 한 장입니다. 합성 이미지는 이 프로젝트에서 만들었습니다. */
  parts: z.array(sourcePartSchema).default([]),
});
export type ArtifactSource = z.infer<typeof sourceSchema>;

/** 딥줌 이미지. 타일은 DZI(Deep Zoom Image) 형식으로 스토리지에 있습니다. */
export const deepZoomImageSchema = z.object({
  /** DZI 설명 파일(.dzi)의 공개 주소 */
  dziUrl: z.string().min(1),
  /** 첫 화면의 큰 사진과 공유 이미지에 쓰는 미리보기(WebP, 긴 변 1600px) */
  previewUrl: z.string().min(1),
  /** 유물 카드·목록에 쓰는 썸네일(WebP, 긴 변 960px). 썸네일이 없던 때 올린 이미지는 없으므로 previewUrl을 대신 씁니다. */
  thumbUrl: z.string().min(1).optional(),
  /** 원본 크기(px) */
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  /** 미리보기가 오기 전에 보여 줄 흐린 저해상도 이미지(data URL) */
  lqip: z.string().startsWith("data:image/"),
  /** 배경·플레이스홀더용 대표 색 */
  dominantColor: z.string().regex(/^#[0-9a-f]{6}$/i),
});
export type DeepZoomImage = z.infer<typeof deepZoomImageSchema>;

/** 어드민에서 편집하는 입력값. 둘째 인수의 글자는 검증에 실패했을 때 보여 줄 안내입니다. */
export const artifactInputSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1, "이름을 입력하세요.").max(80),
  titleOriginal: z.string().trim().max(120).default(""),
  gallery: galleryIdSchema,
  kind: kindIdSchema,
  /** 소유자·사용자 */
  owner: z.string().trim().max(120).default(""),
  /** 만든 이 */
  maker: z.string().trim().max(120).default(""),
  /** 전설 속 권능을 한 문장으로 */
  power: z.string().trim().min(1, "권능을 입력하세요.").max(160),
  /** 처음 기록된 문헌 */
  firstRecord: z.string().trim().min(1, "첫 기록 문헌을 입력하세요.").max(160),
  /** 연표 정렬용: 첫 기록 연도(기원전은 음수) */
  recordYear: z.number().int().min(-3000).max(2100),
  /** 카드·검색 결과에 쓰는 한두 문장 요약 */
  summary: z.string().trim().min(1, "요약을 입력하세요.").max(300),
  /** 해설 본문. 문단은 빈 줄로 나눕니다. */
  story: z.string().trim().min(1, "해설을 입력하세요.").max(8000),
  /** 이미지 대체 텍스트: 사진에 실제로 보이는 것을 설명합니다. KWCAG 5.1.1 */
  imageAlt: z.string().trim().min(1, "이미지 설명을 입력하세요.").max(300),
  status: artifactStatusSchema.default("draft"),
  featured: z.boolean().default(false),
});
export type ArtifactInput = z.infer<typeof artifactInputSchema>;

/** 공개 API가 내보내는 유물. 입력값에 서버가 붙이는 값(id, 출처, 이미지, 주석 수, 수정 시각)을 더합니다(extend). */
export const artifactSchema = artifactInputSchema.extend({
  id: z.string(),
  source: sourceSchema,
  image: deepZoomImageSchema.nullable(),
  annotationCount: z.number().int().nonnegative(),
  updatedAt: z.iso.datetime(),
  /** 내용의 실제 언어. 영어판에서 번역이 없으면(새로 만든 유물 등) "ko"입니다. */
  contentLang: localeSchema.optional(),
});
export type Artifact = z.infer<typeof artifactSchema>;

/** 목록용 요약. 해설 본문과 사진 출처는 상세에서만 쓰므로 뺍니다(목록 응답을 가볍게). */
export const artifactSummarySchema = artifactSchema.omit({ story: true, source: true }).extend({
  /**
   * 검색어가 이름이 아니라 주석에서 맞았으면 그 주석. number는 1부터 세는 투어 순서라 주석 바로가기(?note=N)에 그대로 씁니다.
   * 검색할 때만 있습니다.
   */
  matchedNote: z.object({ number: z.number().int().positive(), title: z.string() }).optional(),
});
export type ArtifactSummary = z.infer<typeof artifactSummarySchema>;

/** 해설 본문을 문단으로 나눕니다. 빈 줄(줄바꿈 두 번)이 문단의 경계이고, 문단 안의 줄바꿈은 공백으로 바꿉니다. */
export function storyParagraphs(story: string): string[] {
  return story
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}
