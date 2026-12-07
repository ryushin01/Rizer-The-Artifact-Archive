// 아카이브의 검색 영역(검색칸, 종류·정렬 셀렉트, 전시실 고르기, 결과 수)입니다.

"use client";

import { ERA_IDS, GALLERIES, galleryName, KINDS, kindName, parseArtifactQuery, SEARCH_MAX_LENGTH, type ArtifactQuery } from "@rizer/domain";
import { useId } from "react";
import { useDispatch, useSelector } from "react-redux";
import styled from "styled-components";

import { useLocale, useMessages } from "@/shared/i18n";
import { media } from "@/shared/config";
import { IconChevronDown, IconSearch, MonoLabel } from "@/shared/ui";

import { cleared, hasActiveFilters, queryChanged, selectArchive } from "../model/slice";

// 정렬 선택지. label은 문구 객체의 키 이름이라, 없는 키를 적으면 타입 오류가 납니다.
const SORTS: { value: ArtifactQuery["sort"]; label: "sortFeatured" | "sortOldest" | "sortNewest" | "sortTitle" }[] = [
  { value: "featured", label: "sortFeatured" },
  { value: "oldest", label: "sortOldest" },
  { value: "newest", label: "sortNewest" },
  { value: "title", label: "sortTitle" },
];

/**
 * 아카이브 검색·필터. 바꿀 때마다 사가가 목록을 다시 불러옵니다(검색어는 잠시 기다림).
 * 전시실은 라디오 버튼이라 화살표 키로 고를 수 있습니다.
 * initialQ: 검색칸의 처음 값을 스토어 대신 정할 때(정적 데모가 주소의 검색어를 넣을 때).
 */
export function ArchiveFilters({ initialQ }: { initialQ?: string } = {}) {
  const dispatch = useDispatch();
  const locale = useLocale();
  const t = useMessages().archive;
  // 시대 이름은 첫 화면 연표의 시대 버튼과 같은 문구를 씁니다(예: "1001~1500년").
  const eraNames = useMessages().timeline;
  const { query, total, status, error } = useSelector(selectArchive);
  // useId는 이 컴포넌트만의 고유한 id를 만들어 줍니다. 서버와 브라우저에서 같은 값이라 label의 htmlFor와 입력칸의 id를 잇는 데 씁니다.
  const id = useId();

  return (
    // role="search"로 "여기가 검색 영역"임을 알립니다. Enter를 눌러도 페이지가 넘어가지 않게 제출을 막습니다(입력하는 대로 찾기 때문).
    <Wrap role="search" aria-label={t.searchLabel} onSubmit={(e) => e.preventDefault()}>
      <Row>
        <Search>
          {/* 입력칸마다 레이블을 답니다. placeholder는 레이블을 대신할 수 없습니다(입력하면 사라집니다). */}
          <label htmlFor={`${id}-q`}>
            <MonoLabel>{t.search}</MonoLabel>
          </label>
          <SearchBox>
            <IconSearch />
            <input
              id={`${id}-q`}
              type="search"
              placeholder={t.placeholder}
              // value가 아니라 defaultValue: 입력값은 브라우저가 들고 있고(비제어), 바뀔 때만 스토어에 알립니다.
              defaultValue={initialQ ?? query.q ?? ""}
              maxLength={SEARCH_MAX_LENGTH}
              // 앞뒤 공백을 떼고, 비면 undefined로 넘겨 조건을 지웁니다.
              onChange={(e) => dispatch(queryChanged({ q: e.target.value.trim() || undefined }))}
              autoComplete="off"
            />
          </SearchBox>
        </Search>
        <SelectField>
          <label htmlFor={`${id}-kind`}>
            <MonoLabel>{t.kind}</MonoLabel>
          </label>
          <SelectBox>
            <select
              id={`${id}-kind`}
              value={query.kind ?? ""}
              // 셀렉트의 값은 그냥 글자열이라, 도메인의 검증 함수를 거쳐 "있는 종류"일 때만 받습니다(빈 값이면 undefined가 되어 조건이 지워집니다).
              onChange={(e) => dispatch(queryChanged({ kind: parseArtifactQuery({ kind: e.target.value }).kind }))}
            >
              <option value="">{t.allKinds}</option>
              {KINDS.map((k) => (
                <option key={k.id} value={k.id}>
                  {kindName(k.id, locale)}
                </option>
              ))}
            </select>
            <IconChevronDown />
          </SelectBox>
        </SelectField>
        <SelectField>
          <label htmlFor={`${id}-era`}>
            <MonoLabel>{t.era}</MonoLabel>
          </label>
          <SelectBox>
            <select
              id={`${id}-era`}
              value={query.era ?? ""}
              // 종류와 같은 방법으로 검증합니다. 연표의 "이 시대 유물 보기" 링크(?era=…)로 들어와도 같은 값이 골라져 있습니다.
              onChange={(e) => dispatch(queryChanged({ era: parseArtifactQuery({ era: e.target.value }).era }))}
            >
              <option value="">{t.allEras}</option>
              {ERA_IDS.map((era) => (
                <option key={era} value={era}>
                  {eraNames[era]}
                </option>
              ))}
            </select>
            <IconChevronDown />
          </SelectBox>
        </SelectField>
        <SelectField>
          <label htmlFor={`${id}-sort`}>
            <MonoLabel>{t.sort}</MonoLabel>
          </label>
          <SelectBox>
            <select
              id={`${id}-sort`}
              // 여기는 value: 스토어의 값이 곧 셀렉트의 값입니다(제어).
              value={query.sort}
              // 정렬도 같은 방법으로 검증합니다. 모르는 값이면 기본값(추천순)이 됩니다.
              onChange={(e) => dispatch(queryChanged({ sort: parseArtifactQuery({ sort: e.target.value }).sort }))}
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {t[s.label]}
                </option>
              ))}
            </select>
            <IconChevronDown />
          </SelectBox>
        </SelectField>
      </Row>

      {/* fieldset + legend: 라디오 묶음에 이름을 붙이는 네이티브 방법입니다. */}
      <Chips>
        <legend>
          <MonoLabel>{t.gallery}</MonoLabel>
        </legend>
        <ChipList>
          {/* 맨 앞에 "전체"(빈 id)를 끼워 넣어 같은 모양으로 그립니다. */}
          {[{ id: "" as const }, ...GALLERIES].map((g) => (
            <Chip key={g.id || "all"}>
              <input
                type="radio"
                // 같은 name의 라디오는 한 묶음입니다. 하나만 고를 수 있고, 화살표 키로 옮겨 다닙니다.
                name={`${id}-gallery`}
                value={g.id}
                checked={(query.gallery ?? "") === g.id}
                // "전체"를 고르면 조건을 지웁니다.
                onChange={() => dispatch(queryChanged({ gallery: g.id === "" ? undefined : g.id }))}
              />
              <span>{g.id ? galleryName(g.id, locale) : t.allGalleries}</span>
            </Chip>
          ))}
        </ChipList>
      </Chips>

      {/* 처음부터 있는 알림 영역. 찾는 중·결과 수·불러오기 실패를 여기서 알립니다(role="status"가 polite를 뜻합니다). */}
      <Summary>
        <p role="status">{status === "loading" ? t.searching : status === "error" ? error : t.total(total)}</p>
        {/* 조건이 하나라도 있을 때만 "조건 지우기"를 보입니다. */}
        {hasActiveFilters(query) && (
          <ResetButton type="button" onClick={() => dispatch(cleared())}>
            {t.clear}
          </ResetButton>
        )}
      </Summary>
    </Wrap>
  );
}

const Wrap = styled.form`
  display: grid;
  gap: 20px;
`;
/**
 * 검색 칸과 선택 칸 셋(종류·시대·정렬). 좁은 화면은 한 줄에 하나씩, 중간 폭은 검색 칸을 한 줄 전체에 두고 아래에 선택 칸 셋을,
 * 넓은 화면은 한 줄에 모두 놓습니다. `1 / -1`은 "첫 칸부터 마지막 칸까지"라는 grid 문법입니다.
 */
const Row = styled.div`
  display: grid;
  gap: 16px;
  align-items: end;
  ${media.md} {
    grid-template-columns: repeat(3, 1fr);
  }
  ${media.lg} {
    grid-template-columns: 1fr 180px 180px 180px;
  }
`;
const Search = styled.div`
  display: grid;
  gap: 8px;
  ${media.md} {
    grid-column: 1 / -1;
  }
  ${media.lg} {
    grid-column: auto;
  }
`;
const SearchBox = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  min-height: 52px;
  border: 1px solid ${({ theme }) => theme.color.lineStrong};
  border-radius: ${({ theme }) => theme.radius.sm};
  background: ${({ theme }) => theme.color.surface};
  &:focus-within {
    outline: 3px solid ${({ theme }) => theme.color.focus};
    outline-offset: 2px;
  }
  svg {
    width: 18px;
    color: ${({ theme }) => theme.color.muted};
  }
  input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    outline: none;
    padding: 12px 0;
  }
  input::placeholder {
    color: ${({ theme }) => theme.color.muted};
  }
`;
const SelectField = styled.div`
  display: grid;
  gap: 8px;
`;
/** 셀렉트 안쪽 여백(테두리 안쪽). 화살표도 오른쪽 끝에서 같은 거리에 둡니다. */
const SELECT_INSET = 14;
/** 화살표 그림의 너비(IconChevronDown은 상자 끝이 곧 그림 끝입니다) */
const SELECT_ICON = 14;
/**
 * 셀렉트와 직접 그린 화살표. 브라우저 기본 화살표는 위치를 맞출 수 없어 appearance: none으로 지우고,
 * 화살표를 칸 오른쪽 끝에서 왼쪽 글자와 같은 거리(테두리 + 안쪽 여백)에 둡니다. 화살표는 꾸밈이라 누르기·낭독에서 뺍니다.
 */
const SelectBox = styled.div`
  position: relative;
  select {
    width: 100%;
    min-height: 52px;
    padding: 0 ${SELECT_INSET + SELECT_ICON + 8}px 0 ${SELECT_INSET}px;
    border: 1px solid ${({ theme }) => theme.color.lineStrong};
    border-radius: ${({ theme }) => theme.radius.sm};
    background: ${({ theme }) => theme.color.surface};
    color: inherit;
    font: inherit;
    appearance: none;
    cursor: pointer;
  }
  svg {
    position: absolute;
    top: 50%;
    right: ${SELECT_INSET + 1}px;
    width: ${SELECT_ICON}px;
    height: ${(SELECT_ICON * 9) / 14}px;
    transform: translateY(-50%);
    color: ${({ theme }) => theme.color.muted};
    pointer-events: none;
  }
`;
const Chips = styled.fieldset`
  border: 0;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
  legend {
    padding: 0;
    margin-bottom: 10px;
  }
`;
const ChipList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;
// 실제 라디오 입력은 투명하게 칩 전체에 겹쳐 두고(opacity: 0), 옆의 span을 칩 모양으로 그립니다.
// 입력이 살아 있으므로 키보드·화면 낭독기가 그대로 동작하고, `input:checked + span`으로 고른 칩의 색을 바꿉니다.
const Chip = styled.label`
  position: relative;
  input {
    position: absolute;
    inset: 0;
    opacity: 0;
    margin: 0;
    cursor: pointer;
  }
  span {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 8px 18px;
    border-radius: ${({ theme }) => theme.radius.pill};
    border: 1px solid ${({ theme }) => theme.color.lineStrong};
    font-size: 14px;
    transition: background 0.2s;
  }
  input:checked + span {
    background: ${({ theme }) => theme.color.text};
    color: ${({ theme }) => theme.color.ink};
    border-color: ${({ theme }) => theme.color.text};
  }
  input:hover + span {
    border-color: ${({ theme }) => theme.color.text};
  }
  input:focus-visible + span {
    outline: 3px solid ${({ theme }) => theme.color.focus};
    outline-offset: 2px;
  }
`;
const Summary = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 13px;
  letter-spacing: 0.06em;
  color: ${({ theme }) => theme.color.muted};
`;
const ResetButton = styled.button`
  border: 0;
  background: none;
  padding: 8px 0;
  min-height: 44px;
  text-decoration: underline;
  text-underline-offset: 4px;
  cursor: pointer;
  color: ${({ theme }) => theme.color.text};
`;
