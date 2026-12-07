// 두 앱 사이의 약속(공개 API의 주소, 조건, 응답 모양)입니다. 한쪽만 고치면 타입 검사에서 바로 드러납니다.

import { z } from "zod";

import { annotationSchema } from "./annotation";
import { artifactSchema, artifactSummarySchema, galleryIdSchema, kindIdSchema, localeSchema } from "./artifact";
import { ERA_IDS } from "./era";

/**
 * 공개 API 계약. 어드민(apps/admin)이 내보내고 공개 사이트(apps/web)가 읽습니다.
 * 경로는 어드민 기준 상대 경로입니다. encodeURIComponent는 주소에 쓸 수 없는 글자를 안전한 표기로 바꿉니다.
 */
export const PUBLIC_API = {
  artifacts: "/api/public/artifacts",
  artifact: (slug: string) => `/api/public/artifacts/${encodeURIComponent(slug)}`,
} as const;

/** 검색어 최대 길이. 더 길면 앞부분만 씁니다(검색 칸의 maxLength도 같습니다). */
export const SEARCH_MAX_LENGTH = 60;

/** 목록 검색 조건. 공개 사이트의 주소 쿼리와 같은 이름을 씁니다. */
export const artifactQuerySchema = z.object({
  q: z
    .string()
    .transform((s) => s.trim().slice(0, SEARCH_MAX_LENGTH).trim())
    .optional(),
  gallery: galleryIdSchema.optional(),
  kind: kindIdSchema.optional(),
  /** 처음 기록된 시대(연표와 같은 구간, ./era의 ERA_RANGES) */
  era: z.enum(ERA_IDS).optional(),
  sort: z.enum(["featured", "oldest", "newest", "title"]).default("featured"),
  /** 한 번에 받을 개수. 없으면 전부. */
  limit: z.coerce.number().int().min(1).max(100).optional(),
  /** 건너뛸 개수("더 보기") */
  offset: z.coerce.number().int().min(0).max(10_000).optional(),
  /** 내용의 언어. 없으면 한국어. */
  locale: localeSchema.optional(),
});
export type ArtifactQuery = z.infer<typeof artifactQuerySchema>;

/**
 * 주소 쿼리 같은 바깥 값을 검색 조건으로 읽습니다. 조건마다 따로 검증해 **잘못된 값만 버립니다.**
 * 한꺼번에 검증하면 하나만 틀려도(limit=500, 없는 전시실 등) 다른 조건까지 모두 기본값으로 돌아가,
 * 거른 결과 대신 유물 전체가 나옵니다.
 */
export function parseArtifactQuery(raw: Record<string, unknown>): ArtifactQuery {
  const shape = artifactQuerySchema.shape;
  const picked: Record<string, unknown> = {};
  // 스키마의 키마다: 값이 비어 있으면 건너뛰고, 그 키의 스키마로만 검증해 통과한 것만 모읍니다.
  for (const key of Object.keys(shape) as (keyof typeof shape)[]) {
    const value = raw[key];
    if (value === undefined || value === null || value === "") continue;
    const parsed = shape[key].safeParse(value);
    if (parsed.success && parsed.data !== undefined && parsed.data !== "") picked[key] = parsed.data;
  }
  // 모은 값으로 전체 스키마를 거쳐 기본값(정렬 featured)을 채웁니다.
  return artifactQuerySchema.parse(picked);
}

// 목록 응답
export const artifactListResponseSchema = z.object({
  items: z.array(artifactSummarySchema),
  /** 조건에 맞는 전체 개수(limit과 상관없이) */
  total: z.number().int().nonnegative(),
});
export type ArtifactListResponse = z.infer<typeof artifactListResponseSchema>;

// 상세 응답
export const artifactDetailResponseSchema = z.object({
  artifact: artifactSchema,
  annotations: z.array(annotationSchema),
  /** 같은 전시실의 다른 유물 */
  related: z.array(artifactSummarySchema),
});
export type ArtifactDetailResponse = z.infer<typeof artifactDetailResponseSchema>;

/** 어드민이 공개 사이트에 캐시를 비우라고 알릴 때 보내는 본문 */
export const revalidateRequestSchema = z.object({
  slugs: z.array(z.string()).default([]),
});
export type RevalidateRequest = z.infer<typeof revalidateRequestSchema>;

/** 캐시 태그. 공개 사이트가 캐시에 붙이고, 어드민의 알림을 받으면 비웁니다. */
export const CACHE_TAGS = {
  artifacts: "artifacts",
  artifact: (slug: string) => `artifact:${slug}`,
} as const;
