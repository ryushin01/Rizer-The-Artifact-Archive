// "브라우저에서만 알 수 있는 값"을 서버 렌더링과 어긋나지 않게 읽는 훅입니다.

import { useSyncExternalStore } from "react";

// useSyncExternalStore는 "값이 바뀌면 알려 달라"는 구독 함수를 요구합니다. 여기서는 지켜볼 것이 없어 아무 일도 하지 않는 함수를 줍니다.
// 컴포넌트 밖에 두어 늘 같은 함수가 넘어가게 합니다(매번 새 함수면 React가 구독을 다시 겁니다).
const subscribeNothing = () => () => {};

/**
 * 브라우저에서만 알 수 있는 값(주소의 쿼리, html에 붙여 둔 표시 등)을 읽습니다.
 * 서버와 하이드레이션 때는 serverValue로 그려 서버가 보낸 HTML과 맞추고, 그 뒤 브라우저의 값으로 한 번 다시 그립니다.
 * 값이 바뀌는 것을 지켜보지는 않습니다(처음 열 때의 값만 필요한 곳에 씁니다).
 *
 * `useState + useEffect`로 "붙은 뒤에 값을 넣는" 방법보다 낫습니다: effect 안에서 상태를 바꾸는 일이 없고,
 * 서버와 브라우저의 값이 달라도 하이드레이션 경고가 나지 않습니다. `<T>`는 값의 타입을 부르는 쪽이 정하게 하는 제네릭입니다.
 */
export function useClientValue<T>(read: () => T, serverValue: T): T {
  // 인수 순서: 구독 함수, 브라우저에서 값을 읽는 함수, 서버(와 하이드레이션)에서 쓸 값을 주는 함수
  return useSyncExternalStore(subscribeNothing, read, () => serverValue);
}
