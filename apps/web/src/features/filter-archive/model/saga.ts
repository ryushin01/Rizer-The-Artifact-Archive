// 아카이브 목록을 불러오는 사가입니다. "검색어를 치는 동안 기다리기"와 "늦게 온 옛 응답 버리기"를 여기서 처리합니다.

import type { ArtifactListResponse, ArtifactQuery } from "@rizer/domain";
import type { PayloadAction } from "@reduxjs/toolkit";
import { call, delay, getContext, put, select, takeLatest, takeLeading } from "redux-saga/effects";

import { ARCHIVE_DISPATCH, type ArchiveDispatch, requestArtifacts, toSearchParams } from "@/shared/api";
import { MESSAGES } from "@/shared/i18n";

import {
  ARCHIVE_PAGE_SIZE,
  cleared,
  fetchFailed,
  fetchSucceeded,
  moreFailed,
  moreRequested,
  moreSucceeded,
  queryChanged,
  retried,
  selectArchive,
  selectArchiveQuery,
  type ArchiveState,
} from "./slice";

/** 검색어를 칠 때는 잠시 기다렸다가 요청합니다. 버튼 필터는 바로 요청합니다. */
const TYPING_DEBOUNCE_MS = 300;

/** 주소를 검색 조건과 맞춥니다(새로고침·공유해도 같은 결과). 기록을 쌓지 않도록 replaceState를 씁니다. */
export function syncUrl(query: ArtifactQuery) {
  const qs = toSearchParams(query).toString();
  window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
}

/** 조건이 바뀌었을 때 목록을 처음부터 다시 읽습니다. */
export function* loadArchive(action: PayloadAction<Partial<ArtifactQuery> | undefined>) {
  // 검색어(q)가 바뀐 경우에만 0.3초 기다립니다. 그 사이에 또 글자를 치면 takeLatest가 이 실행을 취소하므로, 마지막 입력만 요청됩니다(디바운스).
  if (action.type === queryChanged.type && action.payload && "q" in action.payload) {
    yield delay(TYPING_DEBOUNCE_MS);
  }
  // 기다린 뒤의 "지금 조건"을 스토어에서 읽습니다.
  const query: ArtifactQuery = yield select(selectArchiveQuery);
  // 스토어를 만들 때 넣어 둔 dispatch를 꺼냅니다(RTK Query 요청을 보내는 데 필요).
  const dispatch: ArchiveDispatch = yield getContext(ARCHIVE_DISPATCH);
  try {
    // call은 함수를 부르고 끝날 때까지 기다립니다. 첫 묶음(24점)만 받습니다.
    const result: ArtifactListResponse = yield call(requestArtifacts, dispatch, { ...query, limit: ARCHIVE_PAGE_SIZE });
    yield put(fetchSucceeded(result));
    // 성공하면 주소도 조건과 맞춥니다.
    yield call(syncUrl, query);
  } catch {
    // 요청이 실패하면 지금 언어의 안내 문구로 오류 상태를 만듭니다.
    yield put(fetchFailed(MESSAGES[query.locale ?? "ko"].archive.loadError));
  }
}

/** "더 보기": 지금 보이는 개수 뒤의 다음 묶음을 읽습니다. */
export function* loadMore() {
  const { query, items }: ArchiveState = yield select(selectArchive);
  const dispatch: ArchiveDispatch = yield getContext(ARCHIVE_DISPATCH);
  try {
    const result: ArtifactListResponse = yield call(requestArtifacts, dispatch, {
      ...query,
      limit: ARCHIVE_PAGE_SIZE,
      offset: items.length,
    });
    // 요청을 보낼 때의 조건을 함께 넘깁니다. 그사이 조건이 바뀌었으면 리듀서가 이 결과를 버립니다.
    yield put(moreSucceeded({ query, ...result }));
  } catch {
    yield put(moreFailed());
  }
}

/** takeLatest: 새 조건이 오면 진행 중인 요청(과 기다림)을 취소해, 늦게 온 옛 응답이 화면을 덮지 않습니다. */
export function* archiveSaga() {
  yield takeLatest([queryChanged.type, retried.type, cleared.type], loadArchive);
  // takeLeading: 하나가 끝날 때까지 다음 것을 무시합니다. 빠르게 여러 번 눌러도 한 번만 읽습니다.
  yield takeLeading(moreRequested.type, loadMore);
}
