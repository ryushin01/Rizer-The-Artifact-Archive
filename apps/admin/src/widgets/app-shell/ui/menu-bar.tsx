// 화면 위쪽의 메뉴 막대입니다.

"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { useNow } from "../lib/use-now";
import { findNavItem } from "../model/navigation";

// "12월 8일 (월) 오전 2:30" 모양의 시각 포매터
const CLOCK = new Intl.DateTimeFormat("ko-KR", {
  month: "long",
  day: "numeric",
  weekday: "short",
  hour: "numeric",
  minute: "2-digit",
});

// 지금 화면의 메뉴 이름
function CurrentSection() {
  const current = findNavItem(usePathname());
  return current ? <span className="hidden sm:inline">{current.title}</span> : null;
}

// 시각은 브라우저에서만 그립니다. 자리는 미리 잡아 두어 막대가 흔들리지 않게 합니다.
function Clock() {
  const now = useNow();
  return (
    <time className="min-w-[124px] text-right tabular-nums" dateTime={now?.toISOString()}>
      {now ? CLOCK.format(now) : ""}
    </time>
  );
}

/** 화면 위쪽에 붙은 얇은 메뉴 막대(데스크톱 운영체제의 메뉴 막대 모양) */
export function MenuBar() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-7 items-center justify-between border-b border-black/10 bg-white/70 px-4 text-[11px] font-medium text-black/60 backdrop-blur-md">
      <div className="flex items-center gap-4">
        <span className="font-semibold text-black/80">RA</span>
        <span className="hidden sm:inline">Rizer Archive</span>
        <span className="hidden text-black/60 md:inline">전설 유물 관리</span>
        <Suspense fallback={null}>
          <CurrentSection />
        </Suspense>
      </div>
      <Clock />
    </header>
  );
}
