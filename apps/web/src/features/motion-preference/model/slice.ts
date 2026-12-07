import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** system: 운영체제 설정을 따른다, reduce: 움직임을 멈춘다, full: 움직임을 켠다 */
export type MotionMode = "system" | "reduce" | "full";

export type MotionState = { mode: MotionMode; systemReduced: boolean };

/** 지금 움직임을 줄여야 하는지: 사이트에서 껐거나, 따로 정하지 않았는데 운영체제가 줄이기로 되어 있을 때 */
const isReduced = ({ mode, systemReduced }: MotionState) => mode === "reduce" || (mode === "system" && systemReduced);

const initialState: MotionState = { mode: "system", systemReduced: false };

export const motionSlice = createSlice({
  name: "motion",
  initialState,
  reducers: {
    modeChanged(state, action: PayloadAction<MotionMode>) {
      state.mode = action.payload;
    },
    systemChanged(state, action: PayloadAction<boolean>) {
      state.systemReduced = action.payload;
    },
    /** 움직임 켜기·끄기 버튼. 지금 보이는 상태의 반대로 바꾼다. */
    toggled(state) {
      state.mode = isReduced(state) ? "full" : "reduce";
    },
  },
});

export const { modeChanged, systemChanged, toggled } = motionSlice.actions;

type WithMotion = { motion: MotionState };
export const selectReducedMotion = ({ motion }: WithMotion) => isReduced(motion);
export const selectMotionMode = ({ motion }: WithMotion) => motion.mode;
