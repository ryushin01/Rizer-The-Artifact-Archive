// 고치던 폼 내용을 브라우저(localStorage)에 임시 저장해 두었다가, 다시 들어왔을 때 복원하거나 버리게 하는 훅입니다.

"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { z } from "zod";

/** 고친 뒤 이 시간(ms) 동안 더 고치지 않으면 저장합니다. 글자마다 쓰지 않게 모읍니다. */
const SAVE_DELAY = 400;

/** 저장소 키 앞부분. 공개 사이트와 같은 출처가 아니어도 다른 값과 섞이지 않게 앱 이름을 붙입니다. */
const PREFIX = "rizer-admin:draft:";

/** 저장한 임시 저장본의 모양. 브라우저 저장소는 바깥 입력이라 읽을 때 검증합니다. */
const draftSchema = z.object({
  /** 쓴 화면(마운트)의 표시. 지금 화면이 쓴 것은 "다시 들어와 찾은 임시 저장본"으로 보지 않습니다. */
  owner: z.string(),
  savedAt: z.number(),
  /** 임시 저장할 때 폼이 바탕으로 한 유물 버전(새 유물이면 없음) */
  version: z.number().optional(),
  values: z.record(z.string(), z.union([z.string(), z.array(z.string())])),
});
export type FormDraft = z.infer<typeof draftSchema>;

/** 다른 탭이 같은 키를 바꾸면 알려 줍니다(같은 탭의 쓰기는 storage 이벤트가 나지 않음). */
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** 저장소 읽기·쓰기. 사생활 보호 모드·용량 초과로 던지면 임시 저장 없이 넘어갑니다. */
function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // 임시 저장은 덤이라 실패해도 편집은 그대로 이어 갑니다.
  }
}

/** 문자열 → 임시 저장본. 모양이 다르면(예전 형식·손상) 없는 것으로 봅니다. */
function parse(raw: string | null): FormDraft | null {
  if (!raw) return null;
  try {
    const parsed = draftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * 폼 임시 저장. key가 null이면(읽기 전용) 아무것도 하지 않습니다.
 * - found: 이 화면에 들어오기 전에 남아 있던 임시 저장본. 복원하거나 버리기 전까지는 새로 고친 내용을 덮어쓰지 않습니다.
 * - save: 고칠 때마다 부르면 잠시 모았다가 저장합니다. clear: 저장했거나 버릴 때 지웁니다.
 */
export function useFormDraft(key: string | null) {
  const storageKey = key && PREFIX + key;
  // 이 화면(마운트)의 표시. 서버와 브라우저에서 값이 달라도 화면에 그리지 않으므로 상관없습니다.
  const [owner] = useState(() => Math.random().toString(36).slice(2));
  // 복원하거나 버렸으면 더는 묻지 않습니다.
  const [decided, setDecided] = useState(false);
  // 서버 렌더와 첫 하이드레이션에서는 null(셋째 인수)이라 화면이 어긋나지 않습니다.
  const raw = useSyncExternalStore(
    subscribe,
    () => (storageKey ? read(storageKey) : null),
    () => null,
  );
  const parsed = parse(raw);
  // 다른 화면이 쓴 것만 "찾은 임시 저장본"입니다. 지금 화면이 고치며 쓴 것은 묻지 않습니다.
  const found = !decided && parsed && parsed.owner !== owner ? parsed : null;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // 화면을 떠나면 기다리던 저장을 취소합니다(떠난 뒤에 쓰지 않게).
  useEffect(() => () => clearTimeout(timer.current), []);

  /** 기다리던 저장을 취소하고 임시 저장본을 지웁니다. */
  const clear = () => {
    clearTimeout(timer.current);
    if (storageKey) write(storageKey, null);
  };

  return {
    found,
    /** 값을 읽는 함수를 받아 잠시 뒤 저장합니다. 찾은 임시 저장본을 아직 정하지 않았으면 덮어쓰지 않습니다. */
    save(getValues: () => FormDraft["values"] | null, version?: number, delay = SAVE_DELAY) {
      if (!storageKey || found) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const values = getValues();
        if (values) write(storageKey, JSON.stringify({ owner, savedAt: Date.now(), version, values } satisfies FormDraft));
      }, delay);
    },
    clear,
    /** 찾은 임시 저장본을 쓰기로 합니다. 이후 고치는 내용은 이 화면의 것으로 다시 저장됩니다. */
    restore() {
      setDecided(true);
      return found;
    },
    /** 찾은 임시 저장본을 버립니다. */
    discard() {
      setDecided(true);
      clear();
    },
  };
}
