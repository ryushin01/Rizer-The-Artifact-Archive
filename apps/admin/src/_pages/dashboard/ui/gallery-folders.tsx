// 대시보드 오른쪽의 전시실 폴더들입니다.

import { GALLERIES } from "@rizer/domain";
import Link from "next/link";

/** 데스크톱 폴더 아이콘(뒤판·탭·앞판을 겹친 그림). 이름은 아래 이름표가 전합니다. */
function FolderIcon() {
  return (
    <span
      aria-hidden
      className="relative block h-11 w-14 drop-shadow-[0_2px_3px_rgba(0,0,0,0.12)] transition-transform duration-150 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
    >
      <span className="absolute top-0 left-0.5 h-3 w-6 rounded-t-[5px] bg-[#6bbcf7]" />
      <span className="absolute inset-x-0 top-1.5 bottom-0 rounded-[6px] bg-gradient-to-b from-[#7cc4fa] to-[#4aa6ef]" />
      <span className="absolute inset-x-0 top-3.5 bottom-0 rounded-[6px] bg-gradient-to-b from-[#a6d9fd] to-[#62b7f5] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]" />
    </span>
  );
}

/** 열 개 전시실을 바탕 화면 폴더처럼 늘어놓습니다. 누르면 그 전시실로 거른 유물 목록이 열립니다. */
export function GalleryFolders() {
  return (
    <nav aria-labelledby="galleries-title">
      <h2 id="galleries-title" className="sr-only">
        전시실
      </h2>
      <ul className="grid grid-cols-3 justify-items-center gap-x-2 gap-y-3 sm:grid-cols-5 xl:grid-cols-2">
        {GALLERIES.map((g) => (
          <li key={g.id}>
            <Link
              href={`/artifacts?gallery=${g.id}`}
              className="group flex w-[88px] flex-col items-center gap-1 rounded-lg focus-visible:outline-offset-4"
            >
              <FolderIcon />
              <span className="rounded-[5px] bg-white/70 px-1.5 py-0.5 text-center text-[12px] leading-tight break-keep font-medium text-black/80 backdrop-blur-sm group-hover:bg-desk-select group-hover:text-white group-focus-visible:bg-desk-select group-focus-visible:text-white">
                {g.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
