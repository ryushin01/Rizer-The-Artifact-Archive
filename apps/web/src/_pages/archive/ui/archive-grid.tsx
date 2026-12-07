// 아카이브의 검색 결과 격자와 "더 보기"입니다.

"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import styled from "styled-components";

import { ArtifactCard } from "@/entities/artifact";
import { hasMore, moreRequested, retried, selectArchive } from "@/features/filter-archive";
import { useMessages } from "@/shared/i18n";
import { Button, VisuallyHidden } from "@/shared/ui";

/**
 * 검색 결과 격자. 불러오는 동안에는 이전 결과를 흐리게 두고 aria-busy로 알립니다.
 * 결과가 많으면 한 묶음씩 보여 주고 "더 보기"로 이어 붙입니다. 이어 붙이면 새로 붙은 첫 카드로 초점을 옮기고
 * 몇 점을 더 불러왔는지 화면 낭독기에 알립니다(KWCAG 6.1.2, 7.2.1).
 * 알림은 처음부터 있는 영역에서 내용만 바꿉니다. 목록 전체의 상태(찾는 중·결과 수·불러오기 실패)는
 * 검색 영역의 알림(ArchiveFilters의 role="status")이, "더 보기"의 결과는 아래 영역이 알립니다.
 */
export function ArchiveGrid() {
  const dispatch = useDispatch();
  const t = useMessages().archive;
  const { items, total, status, error, more, query } = useSelector(selectArchive);
  const canLoadMore = useSelector(hasMore);
  const listRef = useRef<HTMLUListElement>(null);
  /** "더 보기"를 누른 때의 개수. 결과가 붙으면 그 자리의 카드로 초점을 옮깁니다. */
  const focusFrom = useRef<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const headingId = useId();

  // 목록 개수가 늘었을 때: "더 보기"로 늘어난 것이면 안내를 바꾸고 새로 붙은 첫 카드의 링크로 초점을 옮깁니다.
  useEffect(() => {
    const from = focusFrom.current;
    if (from === null || items.length <= from) return;
    focusFrom.current = null;
    setAnnouncement(t.moreDone(items.length - from, total, items.length));
    listRef.current?.children[from]?.querySelector<HTMLAnchorElement>("a")?.focus();
  }, [items.length, total, t]);

  // 이미 불러오는 중이면 무시합니다. 누른 때의 개수를 기억하고 사가에 요청합니다.
  const loadMore = () => {
    if (more === "loading") return;
    focusFrom.current = items.length;
    setAnnouncement("");
    dispatch(moreRequested());
  };

  // 상태에 따라 가운데에 그릴 것을 고릅니다: 오류, 결과 없음, 결과 격자
  let body;
  if (status === "error") {
    body = (
      <Notice>
        <p>{error}</p>
        <Button type="button" $variant="ghost" onClick={() => dispatch(retried())}>
          {t.retry}
        </Button>
      </Notice>
    );
  } else if (items.length === 0 && status === "idle") {
    body = (
      <Notice>
        <p>{t.empty}</p>
      </Notice>
    );
  } else {
    body = (
      <>
        {/* 쪽 제목(h1) 아래 카드 제목(h3)이 이어지도록, 결과 목록의 제목(h2)을 화면 낭독기에만 둡니다. */}
        <VisuallyHidden as="h2" id={headingId}>
          {t.results}
        </VisuallyHidden>
        <Grid ref={listRef} aria-busy={status === "loading"} aria-labelledby={headingId} $loading={status === "loading"}>
          {items.map((a, i) => (
            <li key={a.id}>
              {/* 맨 위 네 장은 사진을 바로 받습니다. morph: 누르면 사진이 뷰어로 커짐, highlight: 검색어와 맞은 부분 강조 */}
              <ArtifactCard artifact={a} priority={i < 4} morph highlight={query.q} />
            </li>
          ))}
        </Grid>
        <Footer>
          <p>{t.shown(total, items.length)}</p>
          {/* 불러오는 동안에도 버튼을 끄지 않습니다(초점을 잃지 않게). 중복 요청은 위와 사가(takeLeading)가 막습니다. */}
          {canLoadMore && status !== "loading" && (
            <Button type="button" $variant="ghost" onClick={loadMore} aria-busy={more === "loading"}>
              {more === "loading" ? t.moreLoading : t.more}
            </Button>
          )}
          {more === "error" && <p>{t.moreError}</p>}
        </Footer>
      </>
    );
  }

  return (
    <>
      {body}
      {/* "더 보기"가 실패하면 같은 영역에서 알립니다(새로 생기는 role="alert"는 읽히지 않을 수 있습니다). */}
      <VisuallyHidden role="status">{more === "error" ? t.moreError : announcement}</VisuallyHidden>
    </>
  );
}

const Grid = styled.ul<{ $loading: boolean }>`
  list-style: none;
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
  opacity: ${({ $loading }) => ($loading ? 0.5 : 1)};
  transition: opacity 0.3s;
`;
const Footer = styled.div`
  display: grid;
  justify-items: center;
  gap: 16px;
  padding: 48px 0 24px;
  color: ${({ theme }) => theme.color.muted};
  font-size: 14px;
`;
const Notice = styled.div`
  display: grid;
  justify-items: start;
  gap: 16px;
  padding: 48px 0;
  color: ${({ theme }) => theme.color.muted};
`;
