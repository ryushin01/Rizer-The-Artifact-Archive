// 움직임 설정을 운영체제 설정·저장소·문서(html 속성)와 맞추는 사가입니다.

import { buffers, eventChannel, type EventChannel } from "redux-saga";
import { call, put, select, take, takeEvery, fork } from "redux-saga/effects";

import { safeStorage } from "@/shared/lib/safe-storage";

import { modeChanged, type MotionMode, selectMotionMode, selectReducedMotion, systemChanged, toggled } from "./slice";

// localStorage에 설정을 저장하는 이름. 루트 레이아웃의 PRE_PAINT 스크립트도 같은 이름을 읽습니다.
const STORAGE_KEY = "rizer:motion";

/**
 * 운영체제 설정 채널. 구독하자마자 지금 값을 보내는데, 버퍼가 없으면(기본 none) 그 값이 take 전에 버려져
 * 처음 연 화면이 "동작 줄이기"를 모른 채 움직였습니다. 마지막 값 하나를 들고 있게 합니다(buffers.sliding(1)).
 * eventChannel은 브라우저 이벤트를 사가가 take로 받을 수 있는 통로로 바꿔 줍니다.
 */
function systemChannel(): EventChannel<boolean> {
  return eventChannel((emit) => {
    // 미디어 쿼리를 자바스크립트에서 읽습니다. matches가 지금 값이고, 설정이 바뀌면 change 이벤트가 옵니다.
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    emit(query.matches);
    const onChange = (e: MediaQueryListEvent) => emit(e.matches);
    query.addEventListener("change", onChange);
    // 채널이 닫힐 때 리스너를 뗍니다.
    return () => query.removeEventListener("change", onChange);
  }, buffers.sliding(1));
}

/** 운영체제의 "동작 줄이기" 설정을 따라갑니다. */
function* watchSystem() {
  const channel: EventChannel<boolean> = yield call(systemChannel);
  // 값이 올 때마다 스토어에 넣고 문서에 반영하기를 끝없이 되풀이합니다(yield take에서 다음 값이 올 때까지 멈춰 있습니다).
  while (true) {
    const reduced: boolean = yield take(channel);
    yield put(systemChanged(reduced));
    yield call(applyToDocument);
  }
}

/** html[data-motion]을 바꿔 CSS 애니메이션과 스크롤 연출이 함께 멈추게 합니다. */
function* applyToDocument() {
  const reduced: boolean = yield select(selectReducedMotion);
  document.documentElement.dataset.motion = reduced ? "reduce" : "full";
}

/** 사용자가 고른 설정을 저장하고 문서에 반영합니다. */
function* persist() {
  const mode: MotionMode = yield select(selectMotionMode);
  // `call([객체, 메서드], 인수…)`는 메서드를 그 객체의 것으로 부르는 방법입니다(this를 지킵니다).
  yield call([safeStorage, safeStorage.set], STORAGE_KEY, mode);
  yield call(applyToDocument);
}

/** 시작할 때 저장된 설정을 읽고, 운영체제 설정을 지켜보고, 설정이 바뀔 때마다 저장합니다. */
export function* motionSaga() {
  // 서버에는 저장소도 미디어 쿼리도 없습니다.
  if (typeof window === "undefined") return;
  const saved: string | null = yield call([safeStorage, safeStorage.get], STORAGE_KEY);
  // 저장된 값이 우리가 아는 값일 때만 씁니다(다른 값이 들어 있을 수 있습니다).
  if (saved === "reduce" || saved === "full") yield put(modeChanged(saved));
  // fork는 기다리지 않고 따로 돌게 합니다. takeEvery는 해당 액션이 올 때마다 persist를 실행합니다.
  yield fork(watchSystem);
  yield takeEvery([modeChanged.type, toggled.type], persist);
}
