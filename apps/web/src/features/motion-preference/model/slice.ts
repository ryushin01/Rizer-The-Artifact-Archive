// 움직임 설정의 상태입니다. "사용자가 고른 값"과 "운영체제의 값"을 따로 들고, 둘로 실제 동작을 정합니다.

import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** system: 운영체제 설정을 따릅니다, reduce: 움직임을 멈춥니다, full: 움직임을 켭니다 */
export type MotionMode = "system" | "reduce" | "full";

export type MotionState = { mode: MotionMode; systemReduced: boolean };

/** 지금 움직임을 줄여야 하는지: 사이트에서 껐거나, 따로 정하지 않았는데 운영체제가 줄이기로 되어 있을 때. 리듀서와 선택자가 같은 판단을 씁니다. */
const isReduced = ({ mode, systemReduced }: MotionState) => mode === "reduce" || (mode === "system" && systemReduced);

const initialState: MotionState = { mode: "system", systemReduced: false };

export const motionSlice = createSlice({
  name: "motion",
  initialState,
  reducers: {
    /** 저장된 설정을 불러왔을 때 */
    modeChanged(state, action: PayloadAction<MotionMode>) {
      state.mode = action.payload;
    },
    /** 운영체제 설정이 바뀌었을 때 */
    systemChanged(state, action: PayloadAction<boolean>) {
      state.systemReduced = action.payload;
    },
    /** 움직임 켜기·끄기 버튼. 지금 보이는 상태의 반대로 바꿉니다. */
    toggled(state) {
      state.mode = isReduced(state) ? "full" : "reduce";
    },
  },
});

export const { modeChanged, systemChanged, toggled } = motionSlice.actions;

type WithMotion = { motion: MotionState };
/** 움직임을 줄여야 하는지(화면 전환, 커서 점, 히어로, 뷰어가 읽습니다) */
export const selectReducedMotion = ({ motion }: WithMotion) => isReduced(motion);
export const selectMotionMode = ({ motion }: WithMotion) => motion.mode;
