// 저장하지 않은 변경이 있을 때 화면을 떠나기 전에 묻는 훅입니다.

"use client";

import { useEffect } from "react";

// 확인 창의 문구
export const UNSAVED_MESSAGE = "저장하지 않은 변경이 있습니다. 이 화면을 떠나면 사라집니다. 떠날까요?";

/** 같은 출처의 다른 화면으로 가는 링크 클릭인지(새 창·내려받기·보조 키 클릭·같은 화면의 #이동은 아닙니다). */
function leavingLink(event: MouseEvent): HTMLAnchorElement | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  // 누른 곳이 요소인지 확인한 뒤, 자신이나 조상 가운데 링크(a[href])를 찾습니다. `closest<HTMLAnchorElement>`로 찾은 것의 타입을 알려 줍니다.
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return null;
  const url = new URL(link.href, window.location.href);
  // 다른 사이트로 가면 beforeunload가 묻습니다.
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname && url.search === window.location.search) return null;
  return link;
}

/**
 * 저장하지 않은 변경이 있으면 화면을 떠나기 전에 묻습니다.
 * - 새로 고침·창 닫기·다른 사이트로 이동: 브라우저의 beforeunload 확인 창.
 * - Dock 등 앱 안의 링크(클라이언트 이동): App Router는 이동을 막는 API가 없어, 링크 클릭을 캡처 단계에서 먼저 받아
 *   확인 창(window.confirm)으로 묻고 취소하면 이동을 막습니다(React·Next의 Link 처리기보다 먼저 돕니다).
 * 브라우저의 뒤로 가기는 막지 못합니다(App Router가 popstate를 직접 처리).
 */
export function useUnsavedChangesWarning(dirty: boolean, message = UNSAVED_MESSAGE) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      if (!leavingLink(event) || window.confirm(message)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    // 셋째 인수 true는 "캡처 단계"에서 듣겠다는 뜻입니다. 이벤트가 요소에 닿기 전에, 문서에서 먼저 받습니다.
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, message]);
}
