// 캐시 비우기 라우트의 처리 함수입니다. 큐레이터가 관리 화면에서 유물을 저장하면 관리 화면 서버가 이 주소를 부릅니다.

import "server-only";

import { timingSafeEqual } from "node:crypto";

import { CACHE_TAGS, revalidateRequestSchema } from "@rizer/domain";
import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

// 두 글자열이 같은지 "걸리는 시간이 일정하게" 비교합니다(timingSafeEqual).
// 보통의 === 비교는 다른 글자를 만나자마자 끝나므로, 응답 시간을 재서 비밀값을 한 글자씩 맞혀 가는 공격이 가능합니다.
// timingSafeEqual은 길이가 다르면 오류를 던지므로 길이를 먼저 봅니다.
const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * 어드민이 유물을 바꾸면 부르는 캐시 비우기. Authorization: Bearer <REVALIDATE_SECRET>
 * 큐레이터가 저장하고 바로 공개 사이트에서 확인하므로, 오래된 화면을 보여 주지 않고(expire: 0) 다음 요청에서 다시 읽습니다.
 */
export async function revalidateHandler(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  // "Bearer 비밀값" 모양의 헤더에서 앞의 "Bearer "를 떼어 냅니다. `?.`는 헤더가 없으면(null) 뒤를 건너뛰는 문법입니다.
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  // 서버에 비밀값이 설정되지 않았거나 받은 값이 다르면 401로 거절합니다.
  if (!secret || !same(token, secret)) return NextResponse.json({ message: "unauthorized" }, { status: 401 });

  // 본문(JSON)을 읽어 검증합니다. JSON이 아니면 빈 객체로 보고, 스키마의 기본값(slugs: [])이 쓰입니다.
  const parsed = revalidateRequestSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: "bad request" }, { status: 400 });

  // 태그가 붙은 캐시를 비웁니다. 목록 태그는 늘 비우고, 바뀐 유물마다 그 유물의 태그도 비웁니다.
  // Next.js 16의 revalidateTag는 둘째 인수(캐시 수명)를 받습니다. expire: 0은 "지금 바로 낡은 것으로 본다"는 뜻입니다.
  revalidateTag(CACHE_TAGS.artifacts, { expire: 0 });
  for (const slug of parsed.data.slugs) revalidateTag(CACHE_TAGS.artifact(slug), { expire: 0 });
  // 무엇을 비웠는지 돌려줍니다(관리 화면의 로그와 테스트가 확인합니다).
  return NextResponse.json({ revalidated: [CACHE_TAGS.artifacts, ...parsed.data.slugs.map(CACHE_TAGS.artifact)] });
}
