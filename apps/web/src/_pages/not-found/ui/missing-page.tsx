// 없는 주소를 not-found 화면으로 보내는 라우트용 코드입니다.

import { notFound } from "next/navigation";

import { isStaticDemo } from "@/shared/config";

/** 언어별 루트 레이아웃이 나뉘어 있어, 없는 주소를 not-found 화면으로 보냅니다. 반환 타입 never는 "정상적으로 돌아오지 않는다"는 뜻입니다(notFound가 던집니다). */
export function MissingPage(): never {
  notFound();
}

/**
 * 정적 데모는 언어별 없는 주소 화면을 404.html로 미리 만듭니다(Cloudflare Pages가 가장 가까운 404.html을 냅니다).
 * 서버 모드는 요청 때 그립니다.
 */
export const generateMissingParams = isStaticDemo ? () => [{ missing: ["404"] }] : undefined;
