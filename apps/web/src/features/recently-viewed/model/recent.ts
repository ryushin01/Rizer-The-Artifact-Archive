// "최근 본 유물" 기록을 브라우저 저장소(localStorage)에 두고 읽는 모델입니다. 서버에는 아무것도 보내지 않습니다.
// 유물 화면이 열릴 때 기록하고(rememberVisit), 아카이브 화면이 목록을 보여 줍니다(useRecentlyViewed).

import type { Locale } from "@rizer/domain";
import { useSyncExternalStore } from "react";

import { safeStorage } from "@/shared/lib/safe-storage";

/** 기억하는 최대 개수. 넘치면 가장 오래 전에 본 것부터 지웁니다. */
export const RECENT_LIMIT = 6;

// 저장소 키. 언어마다 따로 둡니다(유물 이름이 언어마다 달라서, 한국어판에서 본 이름을 영어판에 보이지 않게).
const keyOf = (locale: Locale) => `rizer:recent:${locale}`;
// 같은 탭 안에서 기록이 바뀌었음을 알리는 이벤트 이름. 다른 탭의 변화는 브라우저의 storage 이벤트가 알려 줍니다.
const CHANGE_EVENT = "rizer:recent-change";

/** 기록 한 건: 주소에 쓰는 slug와 화면에 보일 이름 */
export type RecentItem = { slug: string; title: string };

/** 글자열이고 비어 있지 않으며 너무 길지 않은지 */
const isShortText = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 200;

/**
 * 저장소의 값은 사용자가 고칠 수도 있는 "바깥 입력"이라 읽을 때마다 모양을 확인합니다(틀리면 빈 목록).
 * `value is RecentItem[]`는 "이 함수가 true를 돌려주면 value를 RecentItem[]로 봐도 된다"는 타입 가드 문법입니다.
 * `in`으로 속성이 있는지 확인하면 TypeScript가 그 속성을 읽을 수 있게 좁혀 줍니다.
 */
function isRecentList(value: unknown): value is RecentItem[] {
  return (
    Array.isArray(value) &&
    value.length <= RECENT_LIMIT &&
    value.every(
      (it: unknown) =>
        typeof it === "object" && it !== null && "slug" in it && "title" in it && isShortText(it.slug) && isShortText(it.title),
    )
  );
}

/** 서버와 하이드레이션 때 쓰는 빈 목록. 늘 같은 배열이어야 React가 "바뀌지 않았다"고 봅니다. */
const EMPTY: RecentItem[] = [];

// 마지막으로 읽은 원문과 그 결과를 기억합니다. useSyncExternalStore는 읽을 때마다 같은 값이면 "같은 객체"를 돌려받아야
// 다시 그리지 않으므로, 원문이 그대로면 전에 만든 배열을 그대로 돌려줍니다.
let cache: { raw: string | null; items: RecentItem[] } = { raw: null, items: EMPTY };

/** 기록을 읽습니다(최근 것이 앞). 저장소가 막혔거나 값이 깨졌으면 빈 목록입니다. */
export function readRecent(locale: Locale): RecentItem[] {
  const raw = safeStorage.get(keyOf(locale));
  if (raw === cache.raw) return cache.items;
  let items = EMPTY;
  try {
    // JSON.parse의 결과는 무엇이든 될 수 있어 unknown으로 받고, 타입 가드로 확인한 뒤에만 씁니다.
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    // 저장된 객체에 다른 속성이 있어도 화면에 필요한 두 값만 옮겨 담습니다.
    if (isRecentList(parsed)) items = parsed.map(({ slug, title }) => ({ slug, title }));
  } catch {
    // JSON이 아니면(누가 손으로 고친 값 등) 빈 목록으로 봅니다.
  }
  cache = { raw, items };
  return items;
}

/** 저장소에 쓰고, 같은 탭의 구독자에게 알립니다. */
function write(locale: Locale, items: RecentItem[]) {
  safeStorage.set(keyOf(locale), JSON.stringify(items));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** 유물 하나를 "방금 봄"으로 기록합니다. 이미 있으면 맨 앞으로 옮기고, 개수를 넘으면 뒤를 자릅니다. */
export function rememberVisit(locale: Locale, item: RecentItem) {
  const rest = readRecent(locale).filter((it) => it.slug !== item.slug);
  write(locale, [item, ...rest].slice(0, RECENT_LIMIT));
}

/** 기록을 모두 지웁니다(사용자가 "기록 지우기"를 누를 때). */
export function clearRecent(locale: Locale) {
  write(locale, []);
}

// 기록이 바뀌면 onChange를 부르도록 구독합니다. 돌려주는 함수가 구독을 끊습니다.
// storage 이벤트: 다른 탭에서 바꾼 경우, CHANGE_EVENT: 이 탭에서 바꾼 경우
const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
};

/**
 * 최근 본 유물 목록을 구독합니다. 서버와 하이드레이션 때는 빈 목록이라 서버 HTML과 어긋나지 않고,
 * 그 뒤 브라우저의 기록으로 다시 그립니다. 다른 탭에서 본 유물도 바로 반영됩니다.
 */
export function useRecentlyViewed(locale: Locale): RecentItem[] {
  return useSyncExternalStore(
    subscribe,
    () => readRecent(locale),
    () => EMPTY,
  );
}
