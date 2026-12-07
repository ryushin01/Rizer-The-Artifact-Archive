// 아카이브 목록의 상태(검색 조건, 결과, 불러오는 중인지)와 그것을 바꾸는 액션들입니다.

import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ArtifactQuery, ArtifactSummary } from "@rizer/domain";

/** 화면 주소(?q=…&gallery=…)에 두는 조건의 이름. 페이지 나누기(limit·offset)와 언어는 주소에 두지 않습니다. */
export const ARCHIVE_URL_KEYS = ["q", "gallery", "kind", "era", "sort"] as const;

/** 아카이브 한 번에 보여 줄 개수. "더 보기"를 누를 때마다 이만큼 더 읽습니다. */
export const ARCHIVE_PAGE_SIZE = 24;

// status는 목록 전체의 상태입니다. 글자 세 개 가운데 하나만 될 수 있는 타입(유니언)이라 오타가 나면 타입 오류가 납니다.
export type ArchiveState = {
  query: ArtifactQuery;
  items: ArtifactSummary[];
  total: number;
  status: "idle" | "loading" | "error";
  error: string | null;
  more: "idle" | "loading" | "error";
};

// 두 조건이 같은지. 작은 객체라 JSON 글자열로 바꿔 비교합니다.
const sameQuery = (a: ArtifactQuery, b: ArtifactQuery) => JSON.stringify(a) === JSON.stringify(b);

// 처음 상태: 추천순, 결과 없음
const initialArchiveState: ArchiveState = {
  query: { sort: "featured" },
  items: [],
  total: 0,
  status: "idle",
  error: null,
  more: "idle",
};

export const archiveSlice = createSlice({
  name: "archive",
  initialState: initialArchiveState,
  reducers: {
    /**
     * 서버에서 그린 첫 목록으로 채웁니다. 서버가 공개 API에 닿지 못했으면(error) 빈 목록을 "결과 없음"이 아니라
     * 오류로 보여 주고, 다시 시도(retried)는 브라우저에서 읽습니다.
     */
    hydrated(state, action: PayloadAction<{ query: ArtifactQuery; items: ArtifactSummary[]; total: number; error?: string }>) {
      const { error, ...data } = action.payload;
      // 받은 값(query·items·total)과 상태를 한 번에 덮어씁니다.
      Object.assign(state, data, { status: error ? "error" : "idle", error: error ?? null, more: "idle" });
    },
    /** 검색 조건을 바꿉니다. 일부만 넘기면 나머지는 그대로 둡니다. undefined는 그 조건을 지웁니다. */
    queryChanged(state, action: PayloadAction<Partial<ArtifactQuery>>) {
      state.query = { ...state.query, ...action.payload };
      // 비어 있는 조건은 키 자체를 지웁니다. 남겨 두면 조건을 비교하거나 주소로 만들 때 "빈 값"이 섞입니다.
      for (const key of Object.keys(state.query) as (keyof ArtifactQuery)[]) {
        if (state.query[key] === undefined || state.query[key] === "") delete state.query[key];
      }
      // 정렬은 늘 값이 있어야 합니다. 비어 있으면 추천순으로 둡니다.
      state.query.sort ??= "featured";
      state.status = "loading";
      state.more = "idle";
    },
    /** 다시 시도: 불러오는 중으로 바꾸면 사가가 같은 조건으로 다시 읽습니다. */
    retried(state) {
      state.status = "loading";
    },
    /** 목록을 새로 받았습니다. */
    fetchSucceeded(state, action: PayloadAction<{ items: ArtifactSummary[]; total: number }>) {
      state.items = action.payload.items;
      state.total = action.payload.total;
      state.status = "idle";
      state.error = null;
    },
    /** 목록을 받지 못했습니다. 안내 문구를 함께 둡니다. */
    fetchFailed(state, action: PayloadAction<string>) {
      state.status = "error";
      state.error = action.payload;
    },
    /** 조건 지우기. 언어는 조건이 아니라 화면의 성질이므로 남깁니다. */
    cleared(state) {
      state.query = { sort: "featured", ...(state.query.locale && { locale: state.query.locale }) };
      state.status = "loading";
      state.more = "idle";
    },
    /** "더 보기"를 눌렀습니다. */
    moreRequested(state) {
      state.more = "loading";
    },
    /** 다음 묶음을 붙입니다. 그사이 조건이 바뀌었으면 옛 조건의 결과이므로 버립니다. */
    moreSucceeded(state, action: PayloadAction<{ query: ArtifactQuery; items: ArtifactSummary[]; total: number }>) {
      if (!sameQuery(state.query, action.payload.query)) return;
      // 이미 화면에 있는 유물은 다시 붙이지 않습니다(그사이 순서가 바뀌어 같은 유물이 또 올 수 있습니다).
      const seen = new Set(state.items.map((a) => a.id));
      state.items.push(...action.payload.items.filter((a) => !seen.has(a.id)));
      state.total = action.payload.total;
      state.more = "idle";
    },
    /** "더 보기"가 실패했습니다. 이미 보이는 목록은 그대로 둡니다. */
    moreFailed(state) {
      state.more = "error";
    },
  },
});

export const { cleared, fetchFailed, fetchSucceeded, hydrated, moreFailed, moreRequested, moreSucceeded, queryChanged, retried } =
  archiveSlice.actions;

// 선택자들
type WithArchive = { archive: ArchiveState };
export const selectArchive = ({ archive }: WithArchive) => archive;
export const selectArchiveQuery = ({ archive }: WithArchive) => archive.query;
/** 아직 보여 주지 않은 결과가 남았는지 */
export const hasMore = ({ archive }: WithArchive) => archive.items.length < archive.total;
/** 기본 조건(추천순, 거르지 않음)이 아닌지. "조건 지우기" 버튼을 보일지와 주소의 조건을 적용할지를 정합니다. */
export const hasActiveFilters = (q: ArtifactQuery) => Boolean(q.q || q.gallery || q.kind || q.era || q.sort !== "featured");
