// 유물 목록의 쪽 이동입니다.

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@rizer/ui/components/pagination";

/** 처음·끝과 지금 쪽 앞뒤만 보이고 나머지는 줄임표로 접습니다. 예: 지금 5쪽, 끝 20쪽 → 1 … 4 5 6 … 20 */
export function pageWindow(current: number, last: number): (number | "gap")[] {
  // 후보 쪽 번호를 모아 겹치는 것을 없애고(Set), 범위 밖을 버리고, 작은 순으로 정렬합니다.
  const pages = [...new Set([1, current - 1, current, current + 1, last])].filter((p) => p >= 1 && p <= last).toSorted((a, b) => a - b);
  // 이웃한 번호의 차이가 1보다 크면 그 사이에 "gap"(줄임표)을 끼웁니다.
  return pages.flatMap((p, i) => (i > 0 && p - pages[i - 1]! > 1 ? (["gap", p] as const) : [p]));
}

/**
 * 유물 목록 쪽 이동. 검색 조건(쿼리)을 그대로 두고 page만 바꾼 주소로 가는 링크라 스크립트 없이도 동작합니다.
 * 지금 쪽은 aria-current="page"로 알립니다. 첫 쪽·마지막 쪽에서는 이전·다음 링크를 숨깁니다.
 */
export function ArtifactPagination({
  page,
  pageCount,
  params,
}: {
  page: number;
  pageCount: number;
  /** 유지할 검색 조건(q, gallery, status) */
  params: Record<string, string | undefined>;
}) {
  if (pageCount <= 1) return null;
  // p쪽의 주소. 값이 있는 조건만 쿼리에 넣고, 1쪽은 page를 붙이지 않습니다. `(e): e is [string, string]`은 걸러진 뒤의 타입을 알려 주는 타입 가드입니다.
  const href = (p: number) => {
    const search = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => Boolean(e[1])));
    if (p > 1) search.set("page", String(p));
    const qs = search.toString();
    return `/artifacts${qs ? `?${qs}` : ""}`;
  };
  return (
    <Pagination aria-label="유물 목록 쪽">
      <PaginationContent>
        {page > 1 && (
          <PaginationItem>
            <PaginationPrevious href={href(page - 1)} />
          </PaginationItem>
        )}
        {pageWindow(page, pageCount).map((p, i) =>
          p === "gap" ? (
            <PaginationItem key={`gap-${i}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={p}>
              {/* 이름은 보이는 숫자로 시작하는 낱말이어야 음성 입력("2 쪽")으로도 고릅니다(KWCAG 6.5.3). */}
              <PaginationLink href={href(p)} isActive={p === page} aria-label={`${p} 쪽`}>
                {p}
              </PaginationLink>
            </PaginationItem>
          ),
        )}
        {page < pageCount && (
          <PaginationItem>
            <PaginationNext href={href(page + 1)} />
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
  );
}
