// 화면 아래에 떠 있는 Dock(주 메뉴)입니다.

"use client";

import { Folder, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useState } from "react";

import { BrandLogo } from "@/shared/ui/brand-logo";

import { useNow } from "../lib/use-now";
import { findNavItem } from "../model/navigation";
import { DockActiveDot, DockLabel, dockTile } from "./dock-tile";

// 요일을 한국어로 짧게("월") 만들어 주는 포매터. 만드는 비용이 있어 모듈에서 한 번만 만듭니다.
const WEEKDAY = new Intl.DateTimeFormat("ko-KR", { weekday: "short" });

// 메뉴 타일들. active는 지금 화면의 메뉴 주소입니다.
function NavTiles({ active }: { active: string | undefined }) {
  return (
    <>
      <li className="relative">
        {/* 브랜드 로고(블랙레터 R)가 홈 아이콘입니다. 로고 이름과 이름표가 함께 링크 이름이 됩니다. */}
        <Link href="/" className={dockTile("white")} aria-current={active === "/" ? "page" : undefined}>
          <BrandLogo alt="Rizer Archive" size={24} />
          <DockLabel>대시보드</DockLabel>
        </Link>
        {active === "/" && <DockActiveDot />}
      </li>
      <li aria-hidden className="mx-0.5 h-10 w-px self-center bg-black/10" />
      <li className="relative">
        <Link href="/artifacts" className={dockTile("blue")} aria-current={active === "/artifacts" ? "page" : undefined}>
          <Folder fill="currentColor" aria-hidden />
          <DockLabel>유물</DockLabel>
        </Link>
        {active === "/artifacts" && <DockActiveDot />}
      </li>
    </>
  );
}

// 지금 주소를 읽어 활성 표시를 넣은 메뉴. usePathname은 요청 때만 알 수 있어 Suspense 안에서 씁니다.
function ActiveNavTiles() {
  return <NavTiles active={findNavItem(usePathname())?.href} />;
}

/** 오늘 날짜를 그린 달력 타일. 대시보드의 최근 수정 목록으로 갑니다. */
function CalendarTile() {
  const now = useNow();
  return (
    <Link href="/#recent" className={dockTile("white")}>
      <span aria-hidden className="flex flex-col items-center leading-none">
        <span className="text-[9px] font-bold text-[#ff3b30]">{now ? WEEKDAY.format(now) : ""}</span>
        <span className="mt-0.5 text-[18px] font-semibold text-black tabular-nums">{now ? now.getDate() : ""}</span>
      </span>
      <DockLabel>최근 수정한 유물</DockLabel>
    </Link>
  );
}

/**
 * 화면 아래 가운데 떠 있는 Dock. 사이드바 대신 주 메뉴를 담습니다.
 * 계정 메뉴는 사용자에 따라 달라 서버에서 Suspense로 감싸 슬롯으로 넣습니다.
 */
export function Dock({ siteUrl, account }: { siteUrl?: string; account: ReactNode }) {
  const [quiet, setQuiet] = useState(false);
  // 이름표는 Escape로 언제든 숨길 수 있고, 마우스를 다시 올리거나 초점이 옮겨 가면 다시 보입니다(WCAG 1.4.13).
  // Escape는 초점이 Dock 밖에 있어도 들어야 해서 문서에 리스너를 답니다.
  useEffect(() => {
    const hide = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQuiet(true);
    };
    document.addEventListener("keydown", hide);
    return () => document.removeEventListener("keydown", hide);
  }, []);
  // 다시 보이기. 아래에서 React의 이벤트 속성(onPointerEnter·onFocus)에 답니다. onFocus는 안쪽 요소가 초점을 받아도 불립니다.
  const show = () => setQuiet(false);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div
        // 거짓이면 속성 자체를 빼려고 undefined를 넘깁니다(false를 넘기면 data-quiet="false"가 붙습니다).
        data-quiet={quiet || undefined}
        onPointerEnter={show}
        onFocus={show}
        className="glass group/dock pointer-events-auto flex items-start gap-2.5 px-3 pt-2 pb-2"
      >
        <nav aria-label="주 메뉴">
          <ul className="flex items-start gap-2.5">
            {/* 현재 주소는 요청 때만 알 수 있으므로, 활성 표시가 없는 메뉴를 먼저 그립니다. */}
            <Suspense fallback={<NavTiles active={undefined} />}>
              <ActiveNavTiles />
            </Suspense>
            {siteUrl && (
              <li>
                <a href={siteUrl} target="_blank" rel="noreferrer" className={dockTile("purple")}>
                  <Sparkles aria-hidden />
                  <DockLabel>
                    공개 사이트<span className="sr-only">(새 창)</span>
                  </DockLabel>
                </a>
              </li>
            )}
            <li>
              <CalendarTile />
            </li>
          </ul>
        </nav>
        {account}
      </div>
    </div>
  );
}
