// 주석 투어의 상태(어느 주석을 보고 있는지, 재생 중인지)와 그것을 바꾸는 액션들입니다.

import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

// 슬라이스 하나가 맡는 상태의 모양
export type TourState = {
  ids: string[];
  activeId: string | null;
  playing: boolean;
  markersVisible: boolean;
};

// 처음 상태: 주석 없음, 고른 주석 없음, 멈춤, 번호 표시 켬
const initialState: TourState = { ids: [], activeId: null, playing: false, markersVisible: true };

// createSlice는 리듀서와 액션 만드는 함수를 한 번에 만들어 줍니다.
// 리듀서 안에서 state를 직접 고치는 것처럼 써도 됩니다(Immer가 실제로는 새 객체를 만들어 줍니다).
export const tourSlice = createSlice({
  name: "tour",
  initialState,
  reducers: {
    /** 유물 화면에 들어오면 그 유물의 주석으로 바꿉니다. */
    loaded(state, action: PayloadAction<string[]>) {
      state.ids = action.payload;
      state.activeId = null;
      state.playing = false;
    },
    /** 주석을 고르거나(id) 고른 것을 풉니다(null). */
    selected(state, action: PayloadAction<string | null>) {
      state.activeId = action.payload;
    },
    /** 다음 주석으로. 고른 것이 없으면 첫 주석, 이미 마지막이면 그대로(Math.min으로 끝을 넘지 않게) */
    next(state) {
      const i = state.activeId ? state.ids.indexOf(state.activeId) : -1;
      state.activeId = state.ids[Math.min(i + 1, state.ids.length - 1)] ?? null;
    },
    /** 이전 주석으로. 고른 것이 없으면 마지막 주석, 이미 처음이면 그대로 */
    prev(state) {
      const i = state.activeId ? state.ids.indexOf(state.activeId) : state.ids.length;
      state.activeId = state.ids[Math.max(i - 1, 0)] ?? null;
    },
    /** 투어 재생. 주석이 없으면 아무 일도 하지 않습니다. 재생하면 번호 표시도 켭니다. */
    played(state) {
      if (state.ids.length === 0) return;
      state.playing = true;
      state.markersVisible = true;
      // 끝까지 봤거나 처음이면 첫 주석부터. `at(-1)`은 배열의 마지막 요소입니다.
      if (!state.activeId || state.activeId === state.ids.at(-1)) state.activeId = state.ids[0]!;
    },
    /** 투어 멈춤 */
    paused(state) {
      state.playing = false;
    },
    /** 사진 위의 주석 번호를 보이거나 숨깁니다. */
    markersToggled(state) {
      state.markersVisible = !state.markersVisible;
    },
  },
});

// 액션 만드는 함수들을 꺼내 내보냅니다. 예: dispatch(selected("id"))
export const { loaded, markersToggled, next, paused, played, prev, selected } = tourSlice.actions;

// 선택자(selector): 스토어 전체에서 필요한 부분만 꺼내는 함수. 이 슬라이스가 든 스토어면 어디서든 쓸 수 있게 필요한 모양만 요구합니다.
type WithTour = { tour: TourState };
export const selectTour = ({ tour }: WithTour) => tour;
/** 지금 고른 주석이 마지막인지 */
export const selectIsLast = ({ tour }: WithTour) => tour.activeId !== null && tour.activeId === tour.ids.at(-1);
