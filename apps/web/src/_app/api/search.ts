// 브라우저 검색 API(/api/search)의 처리 함수입니다.

import "server-only";

import { parseArtifactQuery } from "@rizer/domain";
import { clientIp, createRateLimiter, PUBLIC_RATE_LIMIT, RATE_LIMIT_MESSAGE } from "@rizer/domain/rate-limit";
import { NextResponse, type NextRequest } from "next/server";

import { getArtifacts } from "@/shared/api/index.server";

/**
 * 브라우저 검색(아카이브의 redux-saga)이 부르는 검색 API. 공개 사이트의 캐시(유물 태그)를 거쳐 관리 화면의 공개 API를 부릅니다.
 * 같은 조건은 캐시에서 바로 답해 DB까지 가지 않고, 관리 화면에서 저장하면 태그가 비워져 새로 읽습니다.
 * 응답 자체는 CDN에 두지 않습니다(태그를 비워도 CDN의 옛 응답이 남지 않게).
 * 관리 화면은 이 서버의 요청을 제한하지 않으므로, 검색어를 바꿔 가며 캐시를 비켜 DB까지 몰아치지 못하게 여기서 IP마다 셉니다.
 * 모듈 맨 위에 두어 서버가 떠 있는 동안 하나의 계수기를 함께 씁니다.
 */
const limiter = createRateLimiter(PUBLIC_RATE_LIMIT);

export async function searchHandler(request: NextRequest) {
  // 이 IP가 이번 1분 동안 몇 번 불렀는지 세고, 한도를 넘었는지 알려 줍니다.
  const limited = limiter.hit(clientIp(request));
  // 429(요청이 너무 많음)와 함께 몇 초 뒤에 다시 시도하라고 알려 줍니다(retry-after 헤더).
  if (!limited.ok) {
    return NextResponse.json(
      { message: RATE_LIMIT_MESSAGE },
      { status: 429, headers: { "cache-control": "no-store", "retry-after": String(limited.retryAfter) } },
    );
  }
  // 주소의 쿼리(?q=…&gallery=…)를 객체로 바꿔 검증합니다. 잘못된 값만 버리고 나머지 조건은 지킵니다.
  const query = parseArtifactQuery(Object.fromEntries(request.nextUrl.searchParams));
  // 관리 화면에 닿지 못했으면 저장해 둔 사본에서 찾은 결과입니다(화면은 서버가 그린 안내를 이미 띄우고 있습니다).
  // 구조 분해의 `...body`는 offline을 뺀 "나머지 전부"를 모읍니다. offline은 본문이 아니라 헤더로 알립니다.
  const { offline, ...body } = await getArtifacts(query);
  // `...(offline && {...})`: offline이 참일 때만 헤더를 더합니다(거짓이면 펼칠 것이 없어 아무 일도 일어나지 않습니다).
  return NextResponse.json(body, {
    headers: { "cache-control": "no-store", ...(offline && { "x-archive-snapshot": "1" }) },
  });
}
