import { combineReducers, configureStore } from "@reduxjs/toolkit";
import createSagaMiddleware from "redux-saga";
import { all, fork } from "redux-saga/effects";

import { tourSaga, tourSlice } from "@/features/annotation-tour";
import { archiveSaga, archiveSlice } from "@/features/filter-archive";
import { motionSaga, motionSlice } from "@/features/motion-preference";
import { ARCHIVE_DISPATCH, archiveApi } from "@/shared/api";

const rootReducer = combineReducers({
  [motionSlice.name]: motionSlice.reducer,
  [archiveSlice.name]: archiveSlice.reducer,
  [tourSlice.name]: tourSlice.reducer,
  [archiveApi.reducerPath]: archiveApi.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;

function* rootSaga() {
  yield all([fork(motionSaga), fork(archiveSaga), fork(tourSaga)]);
}

/**
 * 요청(또는 스토리)마다 새 스토어를 만든다. 서버에서 그린 데이터는 preloadedState로 넘긴다.
 * 비동기 흐름(검색 요청 취소, 투어 타이머, 설정 저장)은 redux-saga가 맡고, 공개 API 요청은 RTK Query(archiveApi)가 보낸다.
 * RTK Query의 요청은 thunk라서 thunk 미들웨어를 켜 두고, 사가가 쓸 수 있게 dispatch를 사가 컨텍스트에 넣는다.
 */
export function makeStore(preloadedState?: Partial<RootState>) {
  const saga = createSagaMiddleware();
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) => getDefault().concat(archiveApi.middleware, saga),
    devTools: process.env.NODE_ENV !== "production",
  });
  saga.setContext({ [ARCHIVE_DISPATCH]: store.dispatch });
  saga.run(rootSaga);
  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
