// 주석 편집기의 실행 취소·다시 실행 기록입니다. React와 상관없는 순수한 리듀서라 따로 테스트합니다.

import type { Region } from "@rizer/domain";

/** 편집기 목록의 주석 하나 */
export type Item = { id: string; title: string; body: string; region: Region };

/**
 * 실행 취소·다시 실행 기록. present가 지금 목록이고, past는 이전 목록들(오래된 것부터), future는 되돌린 목록들입니다.
 * last는 마지막 변경의 묶음 열쇠와 시각입니다. 같은 칸을 이어서 고치면(글자를 칠 때마다) 한 번의 변경으로 묶습니다.
 */
export type History = { past: Item[][]; present: Item[]; future: Item[][]; last?: { key: string; at: number } };

// 기록을 바꾸는 세 가지 액션
export type HistoryAction =
  /** 목록을 바꿉니다. update는 순수 함수여야 합니다. coalesce가 같고 1초 안이면 앞의 변경과 묶습니다. */
  { type: "apply"; update: (list: Item[]) => Item[]; at: number; coalesce?: string } | { type: "undo" } | { type: "redo" };

/** 기록을 너무 많이 쌓지 않습니다(메모리). */
const LIMIT = 100;
const COALESCE_MS = 1000;

// 처음 상태: 지금 목록만 있고 앞뒤 기록은 비어 있습니다.
export const startHistory = (present: Item[]): History => ({ past: [], present, future: [] });

/** 리듀서: (지금 상태, 액션) → 새 상태. 상태를 고치지 않고 늘 새 객체를 돌려줍니다. */
export function historyReducer(state: History, action: HistoryAction): History {
  switch (action.type) {
    case "apply": {
      const next = action.update(state.present);
      // 바뀐 것이 없으면 기록을 쌓지 않습니다.
      if (next === state.present) return state;
      const last = action.coalesce ? { key: action.coalesce, at: action.at } : undefined;
      // 같은 칸을 1초 안에 이어 고친 것이면 past를 늘리지 않고 지금 목록만 바꿉니다(글자 하나마다 실행 취소가 쌓이지 않게).
      if (action.coalesce && state.last?.key === action.coalesce && action.at - state.last.at < COALESCE_MS) {
        return { ...state, present: next, future: [], last };
      }
      // 지금 목록을 past에 밀어 넣고(최근 100개만 남김) 새 목록을 present로. 새로 고치면 "다시 실행"할 것은 없어집니다.
      return { past: [...state.past, state.present].slice(-LIMIT), present: next, future: [], last };
    }
    // 실행 취소: past의 마지막을 present로 꺼내고, 지금 것은 future 맨 앞에 둡니다.
    case "undo": {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return { past: state.past.slice(0, -1), present: previous, future: [state.present, ...state.future] };
    }
    // 다시 실행: future의 첫 번째를 present로 꺼내고, 지금 것은 past 끝에 둡니다.
    case "redo": {
      const [next, ...rest] = state.future;
      if (!next) return state;
      return { past: [...state.past, state.present], present: next, future: rest };
    }
  }
}
