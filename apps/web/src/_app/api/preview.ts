// 초안 미리보기 라우트의 처리 함수입니다. 관리 화면에서 "공개 사이트에서 미리 보기"를 누르면 이 주소로 들어옵니다.
// `server-only`를 가져오면, 이 파일이 실수로 브라우저 번들에 들어갈 때 빌드가 실패해 비밀값이 새지 않습니다.

import "server-only";

import { localeSchema, safeLocalPath, slugSchema } from "@rizer/domain";
import { verifyPreview } from "@rizer/domain/preview";
import { draftMode } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { localePath } from "@/shared/i18n";

/**
 * 초안 미리보기 시작. 관리 화면이 서명한 링크(/api/preview?slug=…&exp=…&sig=…)로 들어오면 서명을 확인하고
 * 초안 모드 쿠키를 켠 뒤 유물 화면으로 보냅니다. 서명은 두 앱이 함께 가진 REVALIDATE_SECRET으로 확인합니다.
 * 보낼 주소는 받은 값이 아니라 검증한 slug로 만들어 다른 사이트로 보내지 못하게 합니다(오픈 리디렉트 방지).
 */
export async function previewHandler(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  // 주소의 값은 누구나 바꿀 수 있는 "바깥 입력"이므로 Zod 스키마로 검증합니다.
  // safeParse는 실패해도 던지지 않고 결과 객체를 주며, 실패하면 data가 undefined입니다.
  const slug = slugSchema.safeParse(params.get("slug")).data;
  // 언어가 없거나 틀리면 한국어로 봅니다(`??`는 왼쪽이 null·undefined일 때만 오른쪽을 씁니다).
  const locale = localeSchema.safeParse(params.get("locale")).data ?? "ko";
  const secret = process.env.REVALIDATE_SECRET;
  // 비밀값·slug가 모두 있고 서명이 맞아야 통과합니다. `&&`는 앞이 거짓이면 뒤를 실행하지 않으므로, 값이 없을 때는 서명 확인까지 가지 않습니다.
  // exp는 만료 시각(밀리초), sig는 서명입니다.
  const valid = secret && slug && (await verifyPreview(secret, slug, Number(params.get("exp")), params.get("sig") ?? ""));
  // 401(인증 실패)로 답합니다. no-store는 이 응답을 어디에도 캐시하지 말라는 뜻입니다.
  if (!valid) {
    return new NextResponse("미리 보기 링크가 맞지 않거나 만료됐습니다. 관리 화면에서 다시 눌러 주세요.", {
      status: 401,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
  // 초안 모드를 켭니다(Next.js가 쿠키를 심습니다). 이 쿠키가 있는 요청은 캐시를 건너뛰고 비공개 유물도 읽습니다.
  (await draftMode()).enable();
  // 307은 "임시로 저쪽으로 가라"는 응답입니다. request.url을 기준으로 절대 주소를 만듭니다.
  return NextResponse.redirect(new URL(localePath(locale, `/artifacts/${slug}`), request.url), 307);
}

/** 초안 미리보기 끝내기(유물 화면의 안내에 있는 폼이 POST로 보냅니다). 쿠키를 끄고 같은 사이트의 주소로만 돌려보냅니다. */
export async function exitPreviewHandler(request: NextRequest) {
  (await draftMode()).disable();
  // 폼 본문을 읽지 못해도(`.catch(() => null)`) 멈추지 않습니다. safeLocalPath는 다른 사이트 주소를 "/"로 바꿔 줍니다.
  const next = safeLocalPath((await request.formData().catch(() => null))?.get("next"));
  // 303은 "POST를 처리했으니 GET으로 저쪽을 열라"는 응답입니다(폼 제출 뒤에 쓰는 표준 방식).
  return NextResponse.redirect(new URL(next, request.url), 303);
}
