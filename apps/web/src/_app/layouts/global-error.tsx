// 루트 레이아웃 자체가 실패했을 때 Next.js가 대신 그리는 화면입니다(app/global-error.tsx가 이 컴포넌트를 내보냅니다).

"use client";

import { useEffect } from "react";

import { reportError } from "@/shared/lib/monitoring";

/**
 * 루트 레이아웃까지 실패했을 때. 스타일 시스템(테마·글꼴) 없이도 읽히도록 인라인 스타일만 씁니다.
 * 레이아웃을 대신하므로 <html>과 <body>도 직접 그립니다. retry는 Next.js가 넘겨 주는 "다시 그리기" 함수입니다.
 */
export function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  // 화면이 그려진 뒤 오류를 모니터링(Sentry)으로 보냅니다. 의존성 배열 [error] 덕분에 같은 오류로는 한 번만 보냅니다.
  useEffect(() => reportError(error), [error]);
  return (
    <html lang="ko">
      <body style={{ margin: 0, background: "#050505", color: "#f4f2ee", fontFamily: "system-ui, sans-serif" }}>
        {/* React 19는 컴포넌트 안의 <title>을 알아서 <head>로 올려 줍니다. 오류 화면도 고유한 제목을 가집니다. */}
        <title>오류 · Rizer Archive</title>
        <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: 16, textAlign: "center" }}>
          <div>
            <h1>화면을 불러오지 못했습니다</h1>
            <p>잠시 후 다시 시도해 주세요.</p>
            {/* 누를 자리가 충분하도록 높이를 44px 이상으로 둡니다(접근성: 조작 크기). */}
            <button type="button" onClick={retry} style={{ minHeight: 44, padding: "0 20px" }}>
              다시 시도
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
