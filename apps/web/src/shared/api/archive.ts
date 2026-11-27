import { configureStore, type ThunkDispatch, type UnknownAction } from "@reduxjs/toolkit";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query";
import { PUBLIC_API, type ArtifactDetailResponse, type ArtifactListResponse, type ArtifactQuery, type Locale } from "@rizer/domain";

import { apiBase } from "../config/env";

/** 공개 사이트의 검색 API. 브라우저의 검색(아카이브 사가)이 부른다(_app/api/search.ts). */
export const SEARCH_API = "/api/search";

/** 검색 조건을 주소 쿼리로. 기본값(정렬 featured)과 빈 값은 뺀다. */
export function toSearchParams(query: Partial<ArtifactQuery>): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.gallery) params.set("gallery", query.gallery);
  if (query.kind) params.set("kind", query.kind);
  if (query.sort && query.sort !== "featured") params.set("sort", query.sort);
  return params;
}

/** 목록을 부를 주소의 쿼리. 화면 주소(toSearchParams)에 더해 페이지 나누기와 언어를 넣는다. */
function listParams(query: Partial<ArtifactQuery>): string {
  // 페이지 나누기(limit·offset)는 API에만 보내고, 화면 주소(toSearchParams)에는 남기지 않는다.
  const params = toSearchParams(query);
  if (query.limit) params.set("limit", String(query.limit));
  if (query.offset) params.set("offset", String(query.offset));
  if (query.locale && query.locale !== "ko") params.set("locale", query.locale);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/**
 * 목록 주소. 브라우저는 공개 사이트의 검색 API(캐시를 거쳐 관리 화면을 부름)를, 서버는 관리 화면의 공개 API를 직접 부른다.
 * 브라우저가 관리 화면을 직접 부르지 않으므로 같은 검색이 DB까지 가지 않고 공개 사이트의 캐시에서 답한다.
 */
export function listUrl(query: Partial<ArtifactQuery>, inBrowser = typeof window !== "undefined"): string {
  return inBrowser ? `${SEARCH_API}${listParams(query)}` : `${apiBase()}${PUBLIC_API.artifacts}${listParams(query)}`;
}

/** 관리 화면에 보낼 때 덧붙이는 것. 서버는 서버끼리의 비밀값(headers)과 기다릴 시간(timeout, 밀리초)을 넣는다. */
export type ArchiveRequestOptions = { headers?: Record<string, string>; timeout?: number };

type ListArgs = ArchiveRequestOptions & { query: Partial<ArtifactQuery> };
type DetailArgs = ArchiveRequestOptions & { slug: string; locale: Locale; preview: boolean };

/** 브라우저의 상대 주소(/api/search…)를 지금 페이지 기준의 절대 주소로. fetchBaseQuery가 Request를 만들기 때문이다. */
function resolveUrl(url: string): string {
  return typeof window === "undefined" ? url : new URL(url, window.location.href).href;
}

/**
 * 공개 API(RTK Query). 캐시는 호출하는 쪽('use cache' 함수, 사가와 슬라이스)이 정하므로
 * 요청마다 원본을 읽고(cache: no-store, forceRefetch) 결과를 스토어에 오래 두지 않는다(keepUnusedDataFor: 0).
 */
export const archiveApi = createApi({
  reducerPath: "archiveApi",
  baseQuery: fetchBaseQuery({
    cache: "no-store",
    prepareHeaders: (headers) => {
      headers.set("accept", "application/json");
      return headers;
    },
    // 실패 응답의 본문은 읽지 않는다(HTML 오류 화면이어도 상태 코드로만 판단한다).
    responseHandler: (response) => (response.ok ? response.json() : Promise.resolve(null)),
  }),
  keepUnusedDataFor: 0,
  endpoints: (build) => ({
    artifacts: build.query<ArtifactListResponse, ListArgs>({
      query: ({ query, headers, timeout }) => ({ url: resolveUrl(listUrl(query)), headers, timeout }),
    }),
    artifact: build.query<ArtifactDetailResponse, DetailArgs>({
      query: ({ slug, locale, preview, headers, timeout }) => {
        const params = new URLSearchParams();
        if (locale !== "ko") params.set("locale", locale);
        if (preview) params.set("preview", "1");
        const qs = params.toString();
        return { url: `${apiBase()}${PUBLIC_API.artifact(slug)}${qs ? `?${qs}` : ""}`, headers, timeout };
      },
    }),
  }),
});

/** archiveApi의 요청(thunk)을 보낼 수 있는 dispatch. 앱 스토어(_app)와 makeArchiveStore의 스토어가 모두 맞는다. */
export type ArchiveDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

/** 사가가 앱 스토어의 dispatch를 꺼내는 컨텍스트 이름(_app/model/make-store.ts가 넣는다). */
export const ARCHIVE_DISPATCH = "archiveDispatch";

/** 앱 스토어 밖(서버 컴포넌트, 'use cache' 함수)에서 공개 API를 부를 때 쓰는 작은 스토어. 요청마다 새로 만든다. */
export function makeArchiveStore() {
  return configureStore({
    reducer: { [archiveApi.reducerPath]: archiveApi.reducer },
    middleware: (getDefault) => getDefault().concat(archiveApi.middleware),
  });
}

class ArchiveApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** RTK Query의 오류(FetchBaseQueryError·SerializedError)를 이전과 같은 모양의 Error로. 응답 코드가 있으면 status를 붙인다. */
function toArchiveError(error: unknown): Error {
  if (typeof error === "object" && error !== null) {
    if ("status" in error) {
      if (typeof error.status === "number") return new ArchiveApiError(`아카이브 응답 ${error.status}`, error.status);
      const detail = "error" in error && typeof error.error === "string" ? `: ${error.error}` : "";
      return new Error(`아카이브 요청 실패(${String(error.status)})${detail}`);
    }
    if ("message" in error && typeof error.message === "string") return new Error(error.message);
  }
  return new Error(String(error));
}

/** 공개 유물 목록을 dispatch의 스토어로 부른다(브라우저는 아카이브 사가가 앱 스토어로 부른다). */
export async function requestArtifacts(
  dispatch: ArchiveDispatch,
  query: Partial<ArtifactQuery> = {},
  options: ArchiveRequestOptions = {},
): Promise<ArtifactListResponse> {
  const request = dispatch(archiveApi.endpoints.artifacts.initiate({ query, ...options }, { subscribe: false, forceRefetch: true }));
  try {
    return await request.unwrap();
  } catch (error) {
    throw toArchiveError(error);
  }
}

/** 공개 유물 목록(앱 스토어 밖에서). 요청마다 새 스토어로 부른다. */
export function fetchArtifacts(query: Partial<ArtifactQuery> = {}, options?: ArchiveRequestOptions) {
  return requestArtifacts(makeArchiveStore().dispatch, query, options);
}

/**
 * 공개 유물 하나(서버에서만 부른다). 없으면 null.
 * preview가 참이면 비공개 유물도 받는다(초안 미리보기). 관리 화면이 서버끼리의 비밀값을 확인하므로 options.headers에 넣어 보낸다.
 */
export async function fetchArtifact(
  slug: string,
  options: ArchiveRequestOptions = {},
  locale: Locale = "ko",
  { preview = false }: { preview?: boolean } = {},
): Promise<ArtifactDetailResponse | null> {
  const request = makeArchiveStore().dispatch(
    archiveApi.endpoints.artifact.initiate({ slug, locale, preview, ...options }, { subscribe: false, forceRefetch: true }),
  );
  try {
    return await request.unwrap();
  } catch (raw) {
    const error = toArchiveError(raw);
    if (error instanceof ArchiveApiError && error.status === 404) return null;
    throw error;
  }
}
