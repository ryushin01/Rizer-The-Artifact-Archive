// styled-components가 서버 렌더링에서도 동작하게 해 주는 등록부입니다.

"use client";

import { useServerInsertedHTML } from "next/navigation";
import { type ReactNode, useState } from "react";
import { ServerStyleSheet, StyleSheetManager, ThemeProvider } from "styled-components";

import { theme } from "@/shared/config";
import { GlobalStyle } from "@/shared/styles";

/**
 * styled-components SSR 등록부(Next.js 공식 방법). 서버에서 그린 스타일을 <head>에 넣어
 * 첫 화면이 스타일 없이 깜박이지 않게 합니다.
 */
export function StyledRegistry({ children }: { children: ReactNode }) {
  // 서버에서 그리는 동안 만들어진 CSS를 모아 둘 시트입니다. 한 번만 만듭니다(지연 초기화).
  const [sheet] = useState(() => new ServerStyleSheet());
  // 서버가 HTML을 흘려보내는(스트리밍) 사이사이에 불립니다. 그때까지 모인 스타일을 꺼내 HTML에 끼워 넣고 시트를 비웁니다.
  useServerInsertedHTML(() => {
    const styles = sheet.getStyleElement();
    sheet.instance.clearTag();
    return <>{styles}</>;
  });
  // 테마를 내려 주고(ThemeProvider) 전역 스타일을 깝니다. 서버와 브라우저가 함께 쓰는 부분입니다.
  const content = (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      {children}
    </ThemeProvider>
  );
  // 브라우저에서는 styled-components가 스스로 <style>을 다루므로 시트 관리자가 필요 없습니다.
  // `typeof window`는 서버에서 "undefined"입니다(서버에는 window가 없습니다).
  if (typeof window !== "undefined") return content;
  return <StyleSheetManager sheet={sheet.instance}>{content}</StyleSheetManager>;
}
