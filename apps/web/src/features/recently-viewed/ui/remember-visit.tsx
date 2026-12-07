// 유물 화면이 열리면 그 유물을 "최근 본 유물"에 기록하는 보이지 않는 컴포넌트입니다.

"use client";

import { useEffect } from "react";

import { useLocale } from "@/shared/i18n";

import { rememberVisit } from "../model/recent";

/**
 * 화면에 아무것도 그리지 않고, 붙은 뒤에 기록만 합니다(브라우저 저장소는 서버에서 쓸 수 없어 effect 안에서 씁니다).
 * slug나 이름이 바뀌면(관련 유물로 이동) 다시 기록합니다. effect가 바깥 저장소에 쓰는 일은 effect의 본래 용도입니다.
 */
export function RememberVisit({ slug, title }: { slug: string; title: string }) {
  const locale = useLocale();
  useEffect(() => {
    rememberVisit(locale, { slug, title });
  }, [locale, slug, title]);
  return null;
}
