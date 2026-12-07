// 루트 레이아웃까지 실패했을 때의 마지막 오류 화면입니다.

"use client";

import { ErrorNotice } from "@/shared/ui/error-notice";

import "@/_app/styles/globals.css";

/** 루트 레이아웃까지 실패했을 때의 화면. 레이아웃을 대신하므로 html·body를 직접 그리고, 전역 스타일도 직접 가져옵니다. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <title>오류 · Rizer Archive 관리</title>
        <ErrorNotice error={error} retry={retry} />
      </body>
    </html>
  );
}
