// 선으로 그린 아이콘 모음입니다. 이미지 파일 대신 SVG를 코드로 두어 글자색(currentColor)을 따라가게 합니다.

import type { SVGProps } from "react";

/**
 * 모든 아이콘이 함께 쓰는 속성. 장식 아이콘이므로 화면 낭독기에서 숨깁니다(aria-hidden).
 * 이름은 감싸는 버튼의 aria-label이나 옆 글자가 전합니다. `...props`를 마지막에 펼쳐, 쓰는 쪽이 넘긴 값(width 등)이 기본값을 덮어씁니다.
 */
const base = (props: SVGProps<SVGSVGElement>) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
  ...props,
});

export const IconArrowRight = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
export const IconArrowLeft = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);
export const IconPlus = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IconMinus = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M5 12h14" />
  </svg>
);
export const IconHome = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M4 9v11h16V9M2 11l10-8 10 8" />
  </svg>
);
export const IconExpand = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </svg>
);
export const IconPlay = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M7 4l13 8-13 8z" />
  </svg>
);
export const IconPause = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M8 4v16M16 4v16" />
  </svg>
);
export const IconPin = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <circle cx="12" cy="10" r="3" />
    <path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z" />
  </svg>
);
export const IconMotion = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M3 12c3-6 6 6 9 0s6 6 9 0" />
  </svg>
);
export const IconMotionOff = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M3 12h18" />
  </svg>
);
/**
 * 셀렉트의 펼침 화살표. 다른 아이콘과 달리 그림 둘레의 빈 곳 없이 상자에 맞춘 viewBox라(가로 14 : 세로 9),
 * 상자 끝이 곧 그림 끝입니다. 셀렉트의 좌우 간격을 맞출 때 그대로 잴 수 있습니다.
 */
export const IconChevronDown = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base({ viewBox: "5 7.5 14 9", ...p })}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const IconSearch = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-4-4" />
  </svg>
);
export const IconExternal = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />
  </svg>
);
