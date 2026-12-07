// 화면마다 맨 위에 놓는 제목 영역입니다.

import type { ReactNode } from "react";

/** 화면 제목. 가운데 정렬한 작은 머리말(대문자 간격), 굵은 제목, 흐린 설명, 그 아래 동작 버튼. 넘기지 않은 부분은 그리지 않습니다. */
export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 pt-4 text-center">
      {eyebrow && <p className="text-xs font-semibold tracking-[0.15em] text-black/60 uppercase">{eyebrow}</p>}
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
      {description && <p className="max-w-md text-[15px] leading-relaxed text-black/60">{description}</p>}
      {actions && <div className="mt-3 flex flex-wrap items-center justify-center gap-2">{actions}</div>}
    </div>
  );
}
