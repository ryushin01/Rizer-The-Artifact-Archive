"use client";

import { type ArtifactQuery, parseArtifactQuery } from "@rizer/domain";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useDispatch } from "react-redux";

import { queryChanged } from "../model/slice";
import { ArchiveFilters } from "./archive-filters";

const subscribeNothing = () => () => {};

/** 주소의 검색 조건. 기본 조건(추천순, 거르지 않음)이면 undefined */
function queryFromSearch(search: string): Partial<ArtifactQuery> | undefined {
  const params = new URLSearchParams(search);
  const { q, gallery, kind, sort } = parseArtifactQuery(
    Object.fromEntries(["q", "gallery", "kind", "sort"].map((key) => [key, params.get(key) ?? undefined])),
  );
  return q || gallery || kind || sort !== "featured" ? { q, gallery, kind, sort } : undefined;
}

/**
 * 정적 데모(서버가 주소 쿼리를 읽지 못함)의 검색·필터. 빌드 때 기본 조건의 목록을 그려 두고,
 * 주소에 검색 조건(?q=…&kind=…)이 있으면 처음 열 때 브라우저에서 그 조건으로 다시 찾는다(새로고침·공유한 주소도 같은 결과).
 * 빌드한 HTML(빈 주소)과 맞춰 그린 뒤 브라우저의 주소로 한 번 다시 그린다(검색칸은 처음 값만 받으므로 key로 다시 만든다).
 */
export function ArchiveFiltersFromUrl() {
  const dispatch = useDispatch();
  const search = useSyncExternalStore(
    subscribeNothing,
    () => window.location.search,
    () => "",
  );
  const query = useMemo(() => queryFromSearch(search), [search]);
  useEffect(() => {
    if (query) dispatch(queryChanged(query));
  }, [dispatch, query]);
  return <ArchiveFilters key={search} initialQ={query?.q} />;
}
