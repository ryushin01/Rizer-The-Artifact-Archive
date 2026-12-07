// 안내 투어의 "시간 흐름"을 맡는 사가입니다. 8초마다 다음 주석으로 넘어가다가, 사용자가 끼어들면 멈춥니다.

import { delay, put, race, select, take, takeLatest } from "redux-saga/effects";

import { next, paused, played, selectIsLast, selected } from "./slice";

/** 한 주석에 머무는 시간. 읽을 시간을 넉넉히 둡니다(KWCAG 6.2.1 응답 시간). */
const STEP_MS = 8000;

/**
 * 안내 투어: 주석을 차례로 보여 줍니다.
 * 기다리는 동안 사용자가 멈추거나 다른 주석을 고르면 투어를 끝냅니다(사용자의 선택이 우선).
 * 마지막 주석까지 보면 스스로 멈춥니다.
 */
export function* tourLoop() {
  while (true) {
    // race는 여러 일 가운데 "먼저 끝난 하나"만 받습니다. 8초가 먼저 지나면 timeout이 참이고,
    // 그 전에 멈춤·주석 선택 액션이 오면 stop 쪽이 채워집니다. yield의 결과는 타입을 알 수 없어 모양을 적어 줍니다.
    const { timeout } = (yield race({ timeout: delay(STEP_MS), stop: take([paused.type, selected.type]) })) as {
      timeout?: true;
    };
    // 사용자가 끼어들었습니다. 재생 상태를 끄고 끝냅니다.
    if (!timeout) {
      yield put(paused());
      return;
    }
    // select는 스토어의 지금 상태를 읽습니다. 마지막 주석이면 더 넘길 것이 없으므로 멈춥니다.
    const last: boolean = yield select(selectIsLast);
    if (last) {
      yield put(paused());
      return;
    }
    // put은 액션을 보냅니다(dispatch). 다음 주석으로 넘깁니다.
    yield put(next());
  }
}

// takeLatest: 재생(played) 액션이 올 때마다 tourLoop를 시작하고, 이미 돌고 있던 것은 취소합니다. 그래서 타이머가 둘이 되지 않습니다.
export function* tourSaga() {
  yield takeLatest(played.type, tourLoop);
}
