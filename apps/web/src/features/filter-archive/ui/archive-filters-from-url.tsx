// 정적 데모에서만 쓰는 검색·필터입니다. 서버가 없어 주소의 쿼리를 브라우저에서 읽습니다.

"use client";

import { type ArtifactQuery, parseArtifactQuery } from "@rizer/domain";
import { useEffect, useMemo } from "react";
import { useDispatch } from "react-redux";

import { useClientValue } from "@/shared/lib/hooks";

import { ARCHIVE_URL_KEYS, hasActiveFilters, queryChanged } from "../model/slice";
import { ArchiveFilters } from "./archive-filters";

/** 주소의 검색 조건. 기본 조건(추천순, 거르지 않음)이면 undefined */
function queryFromSearch(search: string): Partial<ArtifactQuery> | undefined {
  const params = new URLSearchParams(search);
  // 주소에 두는 조건 네 가지만 꺼내 검증합니다. 잘못된 값은 버려집니다.
  const query = parseArtifactQuery(Object.fromEntries(ARCHIVE_URL_KEYS.map((key) => [key, params.get(key) ?? undefined])));
  return hasActiveFilters(query) ? query : undefined;
}

/**
 * 정적 데모(서버가 주소 쿼리를 읽지 못함)의 검색·필터. 빌드 때 기본 조건의 목록을 그려 두고,
 * 주소에 검색 조건(?q=…&kind=…)이 있으면 처음 열 때 브라우저에서 그 조건으로 다시 찾습니다(새로고침·공유한 주소도 같은 결과).
 * 빌드한 HTML(빈 주소)과 맞춰 그린 뒤 브라우저의 주소로 한 번 다시 그립니다(검색칸은 처음 값만 받으므로 key로 다시 만듭니다).
 */
export function ArchiveFiltersFromUrl() {
  const dispatch = useDispatch();
  // 서버(빌드)에서는 빈 글자열, 브라우저에서는 실제 주소의 쿼리입니다.
  const search = useClientValue(() => window.location.search, "");
  // search가 바뀔 때만 다시 계산합니다. 결과가 객체라, 매번 새 객체가 되면 아래 effect가 계속 다시 실행됩니다.
  const query = useMemo(() => queryFromSearch(search), [search]);
  // 주소에 조건이 있으면 그 조건으로 목록을 다시 찾게 합니다(사가가 요청을 보냅니다).
  useEffect(() => {
    if (query) dispatch(queryChanged(query));
  }, [dispatch, query]);
  // key가 바뀌면 검색 영역을 새로 만듭니다. 검색칸(defaultValue)은 처음 값만 받기 때문입니다.
  return <ArchiveFilters key={search} initialQ={query?.q} />;
}
