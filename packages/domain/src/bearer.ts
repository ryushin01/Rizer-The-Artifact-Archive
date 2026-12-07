// 서버끼리 주고받는 요청이 함께 가진 비밀값(REVALIDATE_SECRET)을 들고 왔는지 확인하는 함수입니다.
// 공개 사이트의 캐시 비우기 라우트와 관리 화면의 공개 API가 같은 확인을 하므로 한곳에 둡니다.
// 서버 라우트에서만 쓰므로 "./bearer" 하위 경로로만 내보냅니다(화면 묶음에 들어갈 일이 없게).

/**
 * 두 바이트 배열이 같은지 "걸리는 시간이 일정하게" 비교합니다.
 * 보통의 === 비교는 다른 글자를 만나자마자 끝나서, 응답 시간을 재며 비밀값을 한 글자씩 맞혀 가는 공격(타이밍 공격)이 가능합니다.
 * 여기서는 다른 곳을 찾아도 멈추지 않고 끝까지 돌며, 차이를 비트 OR(`|=`)로 모아 마지막에 한 번만 봅니다.
 * (Node의 crypto.timingSafeEqual과 같은 생각입니다. 이 패키지는 브라우저에서도 쓰여 Node 전용 모듈을 들이지 않습니다.)
 */
function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  // 길이는 비밀이 아니므로 먼저 봅니다(비밀값의 길이는 설정에서 정해지고, 다르면 어차피 틀린 값입니다).
  if (a.length !== b.length) return false;
  // reduce로 모든 바이트를 돌며 차이를 모읍니다. `^`(XOR)는 두 바이트가 같으면 0, 다르면 0이 아닌 값이라
  // 하나라도 다르면 결과가 0이 아니게 됩니다. `Number(b[i])`: 배열 칸을 읽으면 TypeScript는 undefined일 수도 있다고 보므로
  // 숫자로 바꿔 줍니다(길이를 맞췄으니 실제로는 늘 값이 있습니다).
  const diff = a.reduce((acc, byte, i) => acc | (byte ^ Number(b[i])), 0);
  return diff === 0;
}

/**
 * `Authorization: Bearer <비밀값>` 헤더의 비밀값이 secret과 같은지 봅니다. 비밀값이 설정되지 않았거나 헤더가 없으면 false입니다.
 */
export function hasBearerSecret(request: Request, secret: string | undefined): boolean {
  // "Bearer 비밀값"에서 앞의 "Bearer "를 뗍니다(대소문자 무시, 공백 여러 개 허용). `?.`는 헤더가 없으면(null) 뒤를 건너뜁니다.
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || !token) return false;
  // 글자를 UTF-8 바이트로 바꿔 비교합니다(한글 같은 여러 바이트 글자도 바이트 단위로 똑같이 다룹니다).
  const encoder = new TextEncoder();
  return constantTimeEqual(encoder.encode(token), encoder.encode(secret));
}
