import type { ReactNode } from "react";

/**
 * Dock 아이콘 하나의 모양. 둥근 사각 타일, 위로 살짝 뜨는 마우스 오버, 위쪽에 뜨는 검은 이름표.
 * 이름표는 늘 DOM에 있어 링크·버튼의 접근 이름이 되고(보이는 글자 = 이름, KWCAG 6.5.3),
 * 마우스를 올리거나 키보드 초점이 오면 보인다. Escape를 누르면 Dock이 data-quiet로 숨긴다(WCAG 1.4.13).
 */
const TILE =
  "group/tile relative flex size-10 items-center justify-center rounded-[24%] shadow-[0_2px_6px_rgba(0,0,0,0.25)] transition-[filter,translate] duration-150 hover:-translate-y-0.5 hover:brightness-105 focus-visible:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 [&_svg]:size-[18px] [&_svg]:drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]";

const TONES = {
  white: "border border-black/10 bg-white text-black [&_svg]:drop-shadow-none",
  blue: "bg-gradient-to-b from-[#4ea3fb] to-[#1f6fe0] text-white",
  purple: "bg-gradient-to-b from-[#b57af7] to-[#7426d9] text-white",
  green: "bg-gradient-to-b from-[#34c759] to-[#178a3a] text-white",
} as const;

export type DockTone = keyof typeof TONES;

export function dockTile(tone: DockTone = "white") {
  return `${TILE} ${TONES[tone]}`;
}

export function DockLabel({ children }: { children: ReactNode }) {
  return (
    <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-md bg-black/80 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-white opacity-0 shadow-md backdrop-blur-md transition-opacity duration-150 group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100 group-data-quiet/dock:opacity-0! motion-reduce:transition-none">
      {children}
    </span>
  );
}

/** 지금 보고 있는 화면을 알리는 타일 아래 작은 점 */
export function DockActiveDot() {
  return <span aria-hidden className="absolute -bottom-[7px] left-1/2 size-1 -translate-x-1/2 rounded-full bg-black/60" />;
}
