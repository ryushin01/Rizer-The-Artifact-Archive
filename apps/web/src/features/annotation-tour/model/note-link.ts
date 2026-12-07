// 주석 바로가기 주소(?note=2)를 읽고 만드는 순수 함수들입니다.

/** 주석 바로가기 주소. `?note=2`는 투어 순서로 두 번째 주석입니다(사람이 읽는 번호라 1부터). */
const NOTE_PARAM = "note";

/** 주소 쿼리에서 고를 주석 id. 없거나 범위를 벗어나면 null */
export function noteFromSearch(search: string, ids: string[]): string | null {
  const raw = new URLSearchParams(search).get(NOTE_PARAM);
  // 숫자로만 된 값만 받습니다(`^\d+$`: 처음부터 끝까지 숫자). "2abc"나 "-1" 같은 값은 버립니다.
  if (!raw || !/^\d+$/.test(raw)) return null;
  // 사람이 읽는 번호(1부터)를 배열 위치(0부터)로 바꿉니다. 범위를 벗어나면 undefined이므로 null로 바꿉니다.
  return ids[Number(raw) - 1] ?? null;
}

/** 지금 주소에 고른 주석 번호를 넣거나(없으면 뺀) 새 주소. 다른 쿼리와 해시는 그대로 둡니다. */
export function withNote(href: string, ids: string[], activeId: string | null): string {
  const url = new URL(href);
  const index = activeId ? ids.indexOf(activeId) : -1;
  if (index >= 0) url.searchParams.set(NOTE_PARAM, String(index + 1));
  else url.searchParams.delete(NOTE_PARAM);
  // 출처(https://…)를 뺀 "경로 + 쿼리 + 해시"만 돌려줍니다(history.replaceState에 넘길 값).
  return `${url.pathname}${url.search}${url.hash}`;
}
