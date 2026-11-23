"use client";

import { Folder, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useRef, useState } from "react";

import { useNow } from "../lib/use-now";
import { findNavItem } from "../model/navigation";
import { DockActiveDot, DockLabel, dockTile } from "./dock-tile";

const WEEKDAY = new Intl.DateTimeFormat("ko-KR", { weekday: "short" });

function NavTiles({ active }: { active: string | undefined }) {
  return (
    <>
      <li className="relative">
        {/* 브랜드 로고(블랙레터 R)가 홈 아이콘이다. 로고 이름과 이름표가 함께 링크 이름이 된다. */}
        <Link href="/" className={dockTile("white")} aria-current={active === "/" ? "page" : undefined}>
          <Image src="/brand/logo.png" alt="Rizer Archive" width={24} height={24} />
          <DockLabel>대시보드</DockLabel>
        </Link>
        {active === "/" && <DockActiveDot />}
      </li>
      <li aria-hidden className="mx-0.5 h-10 w-px self-center bg-black/10" />
      <li className="relative">
        <Link
          href="/artifacts"
          className={dockTile("blue")}
          aria-current={active === "/artifacts" ? "page" : undefined}
        >
          <Folder fill="currentColor" aria-hidden />
          <DockLabel>유물</DockLabel>
        </Link>
        {active === "/artifacts" && <DockActiveDot />}
      </li>
    </>
  );
}

function ActiveNavTiles() {
  return <NavTiles active={findNavItem(usePathname())?.href} />;
}

/** 오늘 날짜를 그린 달력 타일. 대시보드의 최근 수정 목록으로 간다. */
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
 * 화면 아래 가운데 떠 있는 Dock. 사이드바 대신 주 메뉴를 담는다.
 * 계정 메뉴는 사용자에 따라 달라 서버에서 Suspense로 감싸 슬롯으로 넣는다.
 */
export function Dock({ siteUrl, account }: { siteUrl?: string; account: ReactNode }) {
  const [quiet, setQuiet] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // 이름표는 Escape로 언제든 숨길 수 있고, 마우스를 다시 올리거나 초점이 옮겨 가면 다시 보인다(WCAG 1.4.13).
  useEffect(() => {
    const dock = ref.current;
    if (!dock) return;
    const hide = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQuiet(true);
    };
    const show = () => setQuiet(false);
    document.addEventListener("keydown", hide);
    dock.addEventListener("pointerenter", show);
    dock.addEventListener("focusin", show);
    return () => {
      document.removeEventListener("keydown", hide);
      dock.removeEventListener("pointerenter", show);
      dock.removeEventListener("focusin", show);
    };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div
        ref={ref}
        data-quiet={quiet || undefined}
        className="glass group/dock pointer-events-auto flex items-start gap-2.5 px-3 pt-2 pb-2"
      >
        <nav aria-label="주 메뉴">
          <ul className="flex items-start gap-2.5">
            {/* 현재 주소는 요청 때만 알 수 있으므로, 활성 표시가 없는 메뉴를 먼저 그린다. */}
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
