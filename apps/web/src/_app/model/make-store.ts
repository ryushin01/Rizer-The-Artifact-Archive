// Redux 스토어를 만드는 파일입니다. 스토어는 "앱 전체가 함께 보는 상태 보관함"입니다.

import { combineReducers, configureStore } from "@reduxjs/toolkit";
import createSagaMiddleware from "redux-saga";
import { all, fork } from "redux-saga/effects";

import { tourSaga, tourSlice } from "@/features/annotation-tour";
import { archiveSaga, archiveSlice } from "@/features/filter-archive";
import { motionSaga, motionSlice } from "@/features/motion-preference";
import { ARCHIVE_DISPATCH, archiveApi } from "@/shared/api";

// 기능마다 나눈 리듀서(슬라이스)를 하나로 합칩니다. `[motionSlice.name]`처럼 대괄호 안에 식을 쓰면 그 값이 키가 됩니다(계산된 속성 이름).
const rootReducer = combineReducers({
  [motionSlice.name]: motionSlice.reducer,
  [archiveSlice.name]: archiveSlice.reducer,
  [tourSlice.name]: tourSlice.reducer,
  [archiveApi.reducerPath]: archiveApi.reducer,
});

// 스토어 전체의 모양을 리듀서에서 자동으로 뽑아냅니다. 리듀서를 고치면 타입도 따라 바뀝니다.
export type RootState = ReturnType<typeof rootReducer>;

// `function*`은 제너레이터 함수입니다. yield에서 멈췄다가 이어서 실행할 수 있어, 사가가 "기다리기·취소하기"를 표현하는 데 씁니다.
// all + fork: 세 기능의 사가를 동시에 띄웁니다.
function* rootSaga() {
  yield all([fork(motionSaga), fork(archiveSaga), fork(tourSaga)]);
}

/**
 * 요청(또는 스토리)마다 새 스토어를 만듭니다. 서버에서 그린 데이터는 preloadedState로 넘깁니다.
 * 비동기 흐름(검색 요청 취소, 투어 타이머, 설정 저장)은 redux-saga가 맡고, 공개 API 요청은 RTK Query(archiveApi)가 보냅니다.
 * RTK Query의 요청은 thunk라서 thunk 미들웨어를 켜 두고, 사가가 쓸 수 있게 dispatch를 사가 컨텍스트에 넣습니다.
 */
export function makeStore(preloadedState?: Partial<RootState>) {
  const saga = createSagaMiddleware();
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    // 기본 미들웨어(thunk 등) 뒤에 RTK Query와 사가 미들웨어를 붙입니다. 미들웨어는 액션이 리듀서에 닿기 전에 거치는 통로입니다.
    middleware: (getDefault) => getDefault().concat(archiveApi.middleware, saga),
    // 브라우저의 Redux 개발 도구는 개발 중에만 연결합니다.
    devTools: process.env.NODE_ENV !== "production",
  });
  // 사가 안에서 getContext로 꺼내 쓸 값을 넣어 둡니다(사가는 스토어를 직접 가져올 수 없습니다).
  saga.setContext({ [ARCHIVE_DISPATCH]: store.dispatch });
  // 사가를 시작합니다. 이때부터 액션을 지켜봅니다.
  saga.run(rootSaga);
  return store;
}

// makeStore가 돌려주는 스토어의 타입입니다.
export type AppStore = ReturnType<typeof makeStore>;
