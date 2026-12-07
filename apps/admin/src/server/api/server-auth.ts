// 요청이 "공개 사이트의 서버"에서 온 것인지 확인합니다.

import "server-only";

import { timingSafeEqual } from "node:crypto";

/**
 * 공개 사이트의 서버가 보낸 요청인지. 두 앱이 함께 가진 비밀값(REVALIDATE_SECRET)을 Bearer로 보냅니다.
 * 이런 요청은 요청 제한을 받지 않고(공개 사이트가 캐시를 다시 채울 때 몰리므로), 초안 미리보기도 읽을 수 있습니다.
 */
export function isTrustedServer(request: Request): boolean {
  const secret = process.env.REVALIDATE_SECRET;
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || !token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(secret);
  // 걸리는 시간이 일정한 비교입니다(보통의 ===는 다른 글자를 만나면 바로 끝나 시간 차이로 값을 짐작할 수 있습니다). 길이가 다르면 던지므로 먼저 확인합니다.
  return a.length === b.length && timingSafeEqual(a, b);
}
