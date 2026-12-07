// 공개 API(관리 화면이 내보내는 유물 목록·상세)를 부르는 코드입니다. 요청은 RTK Query로 보냅니다.

import { configureStore, type ThunkDispatch, type UnknownAction } from "@reduxjs/toolkit";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query";
import { PUBLIC_API, type ArtifactDetailResponse, type ArtifactListResponse, type ArtifactQuery, type Locale } from "@rizer/domain";

import { apiBase } from "../config/env";

/** 공개 사이트의 검색 API. 브라우저의 검색(아카이브 사가)이 부릅니다(_app/api/search.ts). */
export const SEARCH_API = "/api/search";

/** 검색 조건을 주소 쿼리로. 기본값(정렬 featured)과 빈 값은 뺍니다. URLSearchParams는 `a=1&b=2` 모양을 만들고 특수 문자를 알아서 바꿔 줍니다. */
export function toSearchParams(query: Partial<ArtifactQuery>): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.gallery) params.set("gallery", query.gallery);
  if (query.kind) params.set("kind", query.kind);
  if (query.era) params.set("era", query.era);
  if (query.sort && query.sort !== "featured") params.set("sort", query.sort);
  return params;
}

/** 목록을 부를 주소의 쿼리. 화면 주소(toSearchParams)에 더해 페이지 나누기와 언어를 넣습니다. */
function listParams(query: Partial<ArtifactQuery>): string {
  // 페이지 나누기(limit·offset)는 API에만 보내고, 화면 주소(toSearchParams)에는 남기지 않습니다.
  const params = toSearchParams(query);
  if (query.limit) params.set("limit", String(query.limit));
  if (query.offset) params.set("offset", String(query.offset));
  if (query.locale && query.locale !== "ko") params.set("locale", query.locale);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/**
 * 목록 주소. 브라우저는 공개 사이트의 검색 API(캐시를 거쳐 관리 화면을 부름)를, 서버는 관리 화면의 공개 API를 직접 부릅니다.
 * 브라우저가 관리 화면을 직접 부르지 않으므로 같은 검색이 DB까지 가지 않고 공개 사이트의 캐시에서 답합니다.
 * 둘째 인수의 기본값은 "지금 브라우저인지"이고, 테스트는 이 값을 직접 넘겨 두 경우를 모두 확인합니다.
 */
export function listUrl(query: Partial<ArtifactQuery>, inBrowser = typeof window !== "undefined"): string {
  return inBrowser ? `${SEARCH_API}${listParams(query)}` : `${apiBase()}${PUBLIC_API.artifacts}${listParams(query)}`;
}

/** 관리 화면에 보낼 때 덧붙이는 것. 서버는 서버끼리의 비밀값(headers)과 기다릴 시간(timeout, 밀리초)을 넣습니다. */
export type ArchiveRequestOptions = { headers?: Record<string, string>; timeout?: number };

// 두 엔드포인트가 받는 인수의 타입입니다. `A & B`는 두 타입의 속성을 모두 갖는 타입(교차 타입)입니다.
type ListArgs = ArchiveRequestOptions & { query: Partial<ArtifactQuery> };
type DetailArgs = ArchiveRequestOptions & { slug: string; locale: Locale; preview: boolean };

/** 브라우저의 상대 주소(/api/search…)를 지금 페이지 기준의 절대 주소로. fetchBaseQuery가 Request를 만들기 때문입니다(Request는 절대 주소가 필요합니다). */
function resolveUrl(url: string): string {
  return typeof window === "undefined" ? url : new URL(url, window.location.href).href;
}

/**
 * 공개 API(RTK Query). 캐시는 호출하는 쪽('use cache' 함수, 사가와 슬라이스)이 정하므로
 * 요청마다 원본을 읽고(cache: no-store, forceRefetch) 결과를 스토어에 오래 두지 않습니다(keepUnusedDataFor: 0).
 */
export const archiveApi = createApi({
  reducerPath: "archiveApi",
  baseQuery: fetchBaseQuery({
    cache: "no-store",
    prepareHeaders: (headers) => {
      headers.set("accept", "application/json");
      return headers;
    },
    // 실패 응답의 본문은 읽지 않습니다(HTML 오류 화면이어도 상태 코드로만 판단합니다).
    responseHandler: (response) => (response.ok ? response.json() : Promise.resolve(null)),
  }),
  keepUnusedDataFor: 0,
  // 엔드포인트 정의. `build.query<받는 값, 넘기는 인수>`로 타입을 정하고, query가 실제 요청(주소·헤더·제한 시간)을 만듭니다.
  endpoints: (build) => ({
    artifacts: build.query<ArtifactListResponse, ListArgs>({
      query: ({ query, headers, timeout }) => ({ url: resolveUrl(listUrl(query)), headers, timeout }),
    }),
    artifact: build.query<ArtifactDetailResponse, DetailArgs>({
      query: ({ slug, locale, preview, headers, timeout }) => {
        // 한국어와 "미리보기 아님"은 기본값이라 주소에 넣지 않습니다.
        const params = new URLSearchParams();
        if (locale !== "ko") params.set("locale", locale);
        if (preview) params.set("preview", "1");
        const qs = params.toString();
        return { url: `${apiBase()}${PUBLIC_API.artifact(slug)}${qs ? `?${qs}` : ""}`, headers, timeout };
      },
    }),
  }),
});

/** archiveApi의 요청(thunk)을 보낼 수 있는 dispatch. 앱 스토어(_app)와 makeArchiveStore의 스토어가 모두 맞습니다. */
export type ArchiveDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

/** 사가가 앱 스토어의 dispatch를 꺼내는 컨텍스트 이름(_app/model/make-store.ts가 넣습니다). */
export const ARCHIVE_DISPATCH = "archiveDispatch";

/** 앱 스토어 밖(서버 컴포넌트, 'use cache' 함수)에서 공개 API를 부를 때 쓰는 작은 스토어. 요청마다 새로 만듭니다. */
export function makeArchiveStore() {
  return configureStore({
    reducer: { [archiveApi.reducerPath]: archiveApi.reducer },
    middleware: (getDefault) => getDefault().concat(archiveApi.middleware),
  });
}

// 응답 코드(404 등)를 함께 들고 다니는 오류입니다. 생성자 인수에 `readonly`를 붙이면 같은 이름의 읽기 전용 속성이 자동으로 생깁니다.
class ArchiveApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/**
 * RTK Query의 오류(FetchBaseQueryError·SerializedError)를 보통의 Error로 바꿉니다. 응답 코드가 있으면 status를 붙입니다.
 * 받은 값의 타입을 모르므로(unknown) `in`과 `typeof`로 실제 모양을 확인하며 좁혀 갑니다(타입 단언을 쓰지 않습니다).
 */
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

/** 공개 유물 목록을 dispatch의 스토어로 부릅니다(브라우저는 아카이브 사가가 앱 스토어로 부릅니다). */
export async function requestArtifacts(
  dispatch: ArchiveDispatch,
  query: Partial<ArtifactQuery> = {},
  options: ArchiveRequestOptions = {},
): Promise<ArtifactListResponse> {
  // initiate가 요청을 시작합니다. subscribe: false는 결과를 스토어에 붙들어 두지 않겠다는 뜻이고, forceRefetch는 캐시를 쓰지 않고 새로 받습니다.
  const request = dispatch(archiveApi.endpoints.artifacts.initiate({ query, ...options }, { subscribe: false, forceRefetch: true }));
  try {
    // unwrap은 성공하면 데이터를 주고 실패하면 던집니다. 던진 것을 우리 Error로 바꿔 다시 던집니다.
    return await request.unwrap();
  } catch (error) {
    throw toArchiveError(error);
  }
}

/** 공개 유물 목록(앱 스토어 밖에서). 요청마다 새 스토어로 부릅니다. */
export function fetchArtifacts(query: Partial<ArtifactQuery> = {}, options?: ArchiveRequestOptions) {
  return requestArtifacts(makeArchiveStore().dispatch, query, options);
}

/**
 * 공개 유물 하나(서버에서만 부릅니다). 없으면 null.
 * preview가 참이면 비공개 유물도 받습니다(초안 미리보기). 관리 화면이 서버끼리의 비밀값을 확인하므로 options.headers에 넣어 보냅니다.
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
    // 404는 오류가 아니라 "그런 유물이 없다"는 답이므로 null로 돌려줍니다. 그 밖의 실패는 그대로 던집니다.
    if (error instanceof ArchiveApiError && error.status === 404) return null;
    throw error;
  }
}
