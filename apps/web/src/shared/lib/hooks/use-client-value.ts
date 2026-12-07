import { useSyncExternalStore } from "react";

const subscribeNothing = () => () => {};

/**
 * 브라우저에서만 알 수 있는 값(주소의 쿼리, html에 붙여 둔 표시 등)을 읽는다.
 * 서버와 하이드레이션 때는 serverValue로 그려 서버가 보낸 HTML과 맞추고, 그 뒤 브라우저의 값으로 한 번 다시 그린다.
 * 값이 바뀌는 것을 지켜보지는 않는다(처음 열 때의 값만 필요한 곳에 쓴다).
 */
export function useClientValue<T>(read: () => T, serverValue: T): T {
  return useSyncExternalStore(subscribeNothing, read, () => serverValue);
}
