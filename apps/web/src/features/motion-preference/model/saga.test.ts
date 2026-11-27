import { expectSaga } from "redux-saga-test-plan";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { motionSaga } from "./saga";
import { modeChanged, type MotionState, motionSlice, systemChanged, toggled } from "./slice";

/** jsdom에는 matchMedia가 없어 운영체제의 "동작 줄이기" 설정을 흉내 낸다. */
function stubSystem(reduced: boolean) {
  const listeners = new Set<(event: { matches: boolean }) => void>();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced,
    media: query,
    addEventListener: (_: string, listener: (event: { matches: boolean }) => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: (event: { matches: boolean }) => void) => listeners.delete(listener),
  }));
  return { change: (matches: boolean) => listeners.forEach((listener) => listener({ matches })) };
}

type Action = Parameters<typeof motionSlice.reducer>[1];
const withMotion = (state: { motion: MotionState } = { motion: motionSlice.getInitialState() }, action: Action) => ({
  motion: motionSlice.reducer(state.motion, action),
});
const START = { motion: motionSlice.getInitialState() };

describe("움직임 설정 사가", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.motion;
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("저장해 둔 사이트 설정을 불러오고 운영체제 설정을 따라 html에 표시한다", async () => {
    stubSystem(true);
    localStorage.setItem("rizer:motion", "full");
    await expectSaga(motionSaga)
      .withReducer(withMotion, START)
      .put(modeChanged("full"))
      .put(systemChanged(true))
      .silentRun(50);
    // 사이트 설정(full)이 운영체제 설정(줄이기)보다 앞선다.
    expect(document.documentElement.dataset.motion).toBe("full");
  });

  it("토글하면 설정을 저장하고 html 표시를 바꾼다", async () => {
    stubSystem(false);
    await expectSaga(motionSaga)
      .withReducer(withMotion, START)
      .dispatch(toggled())
      .silentRun(50);
    expect(localStorage.getItem("rizer:motion")).toBe("reduce");
    expect(document.documentElement.dataset.motion).toBe("reduce");
  });

  it("운영체제 설정이 바뀌면 따라간다", async () => {
    const system = stubSystem(false);
    const run = expectSaga(motionSaga).withReducer(withMotion, START).silentRun(80);
    setTimeout(() => system.change(true), 10);
    const { storeState } = await run;
    expect(storeState).toEqual({ motion: { mode: "system", systemReduced: true } });
    expect(document.documentElement.dataset.motion).toBe("reduce");
  });

  it("잘못 저장된 값은 무시하고 운영체제 설정을 따른다", async () => {
    stubSystem(false);
    localStorage.setItem("rizer:motion", "fast");
    const { storeState } = await expectSaga(motionSaga).withReducer(withMotion, START).silentRun(30);
    expect(storeState).toEqual({ motion: { mode: "system", systemReduced: false } });
    expect(document.documentElement.dataset.motion).toBe("full");
  });
});
