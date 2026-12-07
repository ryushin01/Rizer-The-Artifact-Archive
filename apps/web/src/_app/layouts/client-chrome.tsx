// "use client"는 이 파일(과 이 파일이 가져오는 것)을 브라우저에서도 실행한다는 표시입니다.
// usePathname 같은 훅은 브라우저에서만 의미가 있으므로 클라이언트 컴포넌트에서 씁니다.

"use client";

import { usePathname } from "next/navigation";

import { stripLocale } from "@/shared/i18n";
import { CursorDot } from "@/widgets/cursor-dot";
import { IntroGate } from "@/widgets/intro-gate";
import { SiteNav } from "@/widgets/site-nav";

/** 모든 화면에 공통인 떠 있는 요소들(아래쪽 메뉴, 커서 점, 입장 화면). 입장 화면은 첫 화면에서만 보입니다. */
export function ClientChrome() {
  // 지금 주소의 경로입니다. 예: "/en/artifacts/excalibur"
  const pathname = usePathname();
  return (
    <>
      <SiteNav />
      <CursorDot />
      {/* 영어판(/en)도 첫 화면으로 치도록 언어 접두사를 떼고 비교합니다. `조건 && <X />`는 조건이 참일 때만 그립니다. */}
      {stripLocale(pathname) === "/" && <IntroGate />}
    </>
  );
}
