// 서버에서 공개 API를 읽고 캐시하는 함수들입니다. 관리 화면이 꺼져 있어도 저장해 둔 사본으로 답하는 "오프라인 대체"가 여기 있습니다.

import "server-only";

import { CACHE_TAGS, type ArtifactDetailResponse, type ArtifactListResponse, type ArtifactQuery, type Locale } from "@rizer/domain";
import { cacheLife, cacheTag } from "next/cache";
import { draftMode } from "next/headers";

import { type ArchiveRequestOptions, fetchArtifact, fetchArtifacts } from "./archive";
import { snapshotDetail, snapshotList } from "./snapshot";

/** 관리 화면(공개 API)을 기다리는 시간 */
const ARCHIVE_TIMEOUT_MS = 8000;

/**
 * 관리 화면이 공개 사이트의 서버로 알아보는 비밀값(두 앱이 함께 가진 REVALIDATE_SECRET).
 * 이 요청은 공개 API의 요청 제한을 받지 않고, 초안 미리보기로 비공개 유물도 읽습니다. 서버에서만 씁니다.
 */
function serverOptions(): ArchiveRequestOptions {
  const secret = process.env.REVALIDATE_SECRET;
  // 관리 화면이 답하지 않으면 오래 기다리지 않고 저장해 둔 사본으로 넘어갑니다(fetchBaseQuery의 timeout).
  // 비밀값이 있을 때만 인증 헤더를 더합니다(`...(조건 && {…})`).
  return { timeout: ARCHIVE_TIMEOUT_MS, ...(secret && { headers: { authorization: `Bearer ${secret}` } }) };
}

/**
 * 서버에서 읽는 공개 API. 결과를 캐시해 두고, 어드민이 바꾸면 /api/revalidate로 태그를 비웁니다.
 * 어드민에 닿지 못하면(꺼져 있음, DB 끊김, 시간 초과) 저장해 둔 사본(snapshot.ts)으로 답하고 offline을 붙입니다.
 * 이때는 짧게만 캐시해, 다음 요청에서 다시 시도합니다.
 */
export async function getArtifacts(query: Partial<ArtifactQuery> = {}): Promise<ArtifactListResponse & { offline?: boolean }> {
  // Next.js 16의 Cache Components: 이 함수의 결과를 인수(query)별로 캐시합니다. 같은 조건으로 다시 부르면 함수를 실행하지 않고 저장한 결과를 줍니다.
  "use cache";
  // 캐시에 이름표(태그)를 붙입니다. 나중에 이 태그를 비우면(revalidateTag) 이 캐시가 지워집니다.
  cacheTag(CACHE_TAGS.artifacts);
  try {
    const result = await fetchArtifacts(query, serverOptions());
    // 성공한 결과는 며칠 동안 보관합니다(그 전에 유물이 바뀌면 태그로 비웁니다).
    cacheLife("days");
    return result;
  } catch (error) {
    console.warn("[archive] 공개 API에 닿지 못했습니다:", error instanceof Error ? error.message : error);
    // 사본으로 답한 결과는 몇 초만 보관합니다. 관리 화면이 돌아오면 곧 진짜 데이터로 바뀝니다.
    cacheLife("seconds");
    return { ...(await snapshotList(query)), offline: true };
  }
}

/**
 * 초안 미리보기로 읽은 유물이면 preview가 참입니다(화면이 안내를 띄우고 검색 엔진에서 뺍니다).
 * 어드민에 닿지 못해 저장해 둔 사본으로 읽었으면 offline이 참입니다(화면이 안내를 띄웁니다).
 */
export type ArtifactDetail = ArtifactDetailResponse & { preview?: boolean; offline?: boolean };

/**
 * 유물 하나. 없으면 null. 어드민에 닿지 못하면 저장해 둔 사본으로 답하고, 사본에도 없으면 "offline"
 * (둘 다 404로 굳지 않게 짧게만 캐시합니다).
 * 초안 모드(관리 화면의 "공개 사이트에서 미리 보기")면 Next.js가 이 캐시를 건너뛰고, 비공개 유물도 읽습니다.
 */
export async function getArtifact(slug: string, locale: Locale = "ko"): Promise<ArtifactDetail | null | "offline"> {
  "use cache";
  // 목록 태그와 이 유물의 태그를 함께 붙입니다. 둘 중 하나만 비워도 이 캐시가 지워집니다.
  cacheTag(CACHE_TAGS.artifacts, CACHE_TAGS.artifact(slug));
  // 구조 분해에서 `isEnabled: preview`는 isEnabled를 preview라는 이름으로 받는다는 뜻입니다.
  const { isEnabled: preview } = await draftMode();
  try {
    const result = await fetchArtifact(slug, serverOptions(), locale, { preview });
    cacheLife("days");
    // 미리보기로 읽은 유물에는 표시를 붙여 돌려줍니다.
    return result && preview ? { ...result, preview: true } : result;
  } catch (error) {
    console.warn(`[archive] ${slug}을(를) 불러오지 못했습니다:`, error instanceof Error ? error.message : error);
    cacheLife("seconds");
    // 사본에 있으면 사본으로, 없으면 "offline"이라는 글자로 답해 화면이 안내를 띄우게 합니다.
    const copy = await snapshotDetail(slug, locale);
    return copy ? { ...copy, offline: true } : "offline";
  }
}
