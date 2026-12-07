// 요청이 "공개 사이트의 서버"에서 온 것인지 확인합니다.

import "server-only";

import { hasBearerSecret } from "@rizer/domain/bearer";

/**
 * 공개 사이트의 서버가 보낸 요청인지. 두 앱이 함께 가진 비밀값(REVALIDATE_SECRET)을 Bearer로 보냅니다.
 * 이런 요청은 요청 제한을 받지 않고(공개 사이트가 캐시를 다시 채울 때 몰리므로), 초안 미리보기도 읽을 수 있습니다.
 * 비교는 공개 사이트의 캐시 비우기 라우트와 같은 함수(시간이 일정한 비교)를 씁니다.
 */
export function isTrustedServer(request: Request): boolean {
  return hasBearerSecret(request, process.env.REVALIDATE_SECRET);
}
