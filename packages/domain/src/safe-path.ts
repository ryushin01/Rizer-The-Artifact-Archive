// "밖에서 받은 이동 주소"를 안전하게 받는 함수입니다.

// 주소를 해석할 때 쓰는 가짜 기준 출처. 해석한 결과의 출처가 이것과 같아야 "같은 사이트 안의 경로"입니다.
const BASE = "http://same-site.invalid";

/**
 * 밖에서 받은 이동 주소(로그인 뒤 돌아갈 곳, 미리 보기를 끝낸 뒤 갈 곳)를 같은 사이트 안의 경로로만 받습니다.
 * "/"로 시작하는지만 보면 "/\evil.com"을 놓칩니다. 브라우저와 URL 해석은 역슬래시를 슬래시로 읽어 "//evil.com"(다른 사이트)으로 갑니다.
 * 그래서 실제로 해석한 주소의 출처를 비교하고, 해석한 경로(쿼리·해시 포함)를 돌려줍니다. 아니면 fallback.
 * 해석한 경로도 "//"로 시작하면 받지 않습니다. "/a/..//evil.com"은 해석하면 출처는 그대로지만 경로가 "//evil.com"이 되어,
 * 돌려준 값을 리다이렉트가 다시 해석할 때 다른 사이트가 됩니다.
 */
export function safeLocalPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE || url.pathname.startsWith("//")) return fallback;
    const path = `${url.pathname}${url.search}${url.hash}`;
    // 돌려줄 값을 한 번 더 해석해도 같은 사이트의 같은 경로여야 합니다.
    const again = new URL(path, BASE);
    return again.origin === BASE && `${again.pathname}${again.search}${again.hash}` === path ? path : fallback;
  } catch {
    return fallback;
  }
}
