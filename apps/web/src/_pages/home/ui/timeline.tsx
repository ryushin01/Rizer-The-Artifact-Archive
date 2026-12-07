// 첫 화면의 연표입니다.

"use client";

import { galleryOf } from "@rizer/domain";
import Link from "next/link";
import { useState } from "react";
import styled from "styled-components";

import { media } from "@/shared/config";
import { useLocale, useLocalePath, useMessages, yearLabel } from "@/shared/i18n";
import { Container, MonoLabel, RedDot, SectionHeader } from "@/shared/ui";

import type { TimelineItem } from "../model";

/** 연표를 나누는 시대. 고른 시대의 유물만 보여 줘 300점에 이르는 유물을 한 줄로 넘기지 않아도 되게 합니다. test는 연도가 그 시대인지 판단합니다. */
const ERAS = [
  { id: "all", test: () => true },
  { id: "ancient", test: (y: number) => y < 0 },
  { id: "classical", test: (y: number) => y >= 0 && y <= 1000 },
  { id: "medieval", test: (y: number) => y > 1000 && y <= 1500 },
  { id: "modern", test: (y: number) => y > 1500 },
] as const;
// ERAS의 id들만 모은 타입("all" | "ancient" | …). 배열에서 타입을 뽑아 쓰면 목록을 고칠 때 타입도 함께 바뀝니다.
type EraId = (typeof ERAS)[number]["id"];

/**
 * 첫 기록 연표. 『리그베다』부터 근대 소설까지, 유물이 처음 글로 남은 순서입니다.
 * 순서 있는 목록이라 화면 낭독기도 연대순으로 읽습니다. 가로로 넘겨 보고, 시대 버튼으로 거릅니다.
 * 시대 버튼은 눌림 상태(aria-pressed)를 가진 네이티브 버튼입니다.
 */
export function Timeline({ artifacts }: { artifacts: TimelineItem[] }) {
  const locale = useLocale();
  const t = useMessages().timeline;
  const path = useLocalePath();
  const [era, setEra] = useState<EraId>("all");
  // 연도순, 같은 해면 이름순. toSorted는 props로 받은 배열을 건드리지 않고 새 배열을 줍니다.
  const sorted = artifacts.toSorted((a, b) => a.recordYear - b.recordYear || a.title.localeCompare(b.title));
  // 고른 시대의 판단 함수로 거릅니다.
  const test = ERAS.find((e) => e.id === era)!.test;
  const shown = sorted.filter((a) => test(a.recordYear));
  return (
    <Section id="timeline" aria-labelledby="timeline-title">
      <Container>
        <SectionHeader index="04" label="First Records" titleId="timeline-title" title={t.title} description={t.description} />
        <Eras role="group" aria-label={t.eras}>
          {ERAS.map((e) => (
            <EraButton key={e.id} type="button" aria-pressed={era === e.id} onClick={() => setEra(e.id)}>
              {/* 시대 이름 옆에 그 시대의 유물 수를 보입니다. */}
              {t[e.id]} <span>{sorted.filter((a) => e.test(a.recordYear)).length}</span>
            </EraButton>
          ))}
        </Eras>
      </Container>
      {/* 키보드로도 가로로 넘기도록 초점을 받는 영역. 이름을 붙이려면 역할이 있어야 해서 region으로 두고, */}
      {/* 섹션(같은 제목의 region)과 구별되는 짧은 이름을 줍니다(같은 이름의 영역이 둘이면 axe landmark-unique). */}
      <Scroller role="region" tabIndex={0} aria-label={t.scroller}>
        {/* 시대를 바꾸면 목록을 새로 만들어 가로 스크롤 위치가 처음으로 돌아갑니다. */}
        <List key={era}>
          {shown.map((a) => (
            <Item key={a.id}>
              <Year>{yearLabel(a.recordYear, locale)}</Year>
              {/* 연표 선 위의 붉은 점(꾸밈) */}
              <Marker aria-hidden>
                <RedDot />
              </Marker>
              <Link href={path(`/artifacts/${a.slug}`)}>{a.title}</Link>
              <Record>{a.firstRecord}</Record>
              <MonoLabel>{galleryOf(a.gallery).labelEn}</MonoLabel>
            </Item>
          ))}
        </List>
      </Scroller>
    </Section>
  );
}

const Section = styled.section`
  display: grid;
  gap: 48px;
  padding: 120px 0;
  scroll-margin-top: 24px;
`;
const Scroller = styled.div`
  overflow-x: auto;
  padding: 0 16px 24px;
  scrollbar-width: thin;
  ${media.md} {
    padding-inline: 40px;
  }
`;
const List = styled.ol`
  position: relative;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 220px;
  list-style: none;
  &::before {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: 46px;
    height: 1px;
    background: ${({ theme }) => theme.color.lineStrong};
  }
`;
const Item = styled.li`
  display: grid;
  gap: 8px;
  align-content: start;
  padding-right: 24px;
  a {
    font-size: 18px;
    font-weight: 700;
    text-underline-offset: 4px;
  }
`;
const Year = styled.span`
  font-family: ${({ theme }) => theme.font.display};
  font-size: 16px;
  font-weight: 700;
  height: 28px;
`;
const Marker = styled.span`
  position: relative;
  height: 20px;
  display: flex;
  align-items: center;
`;
const Record = styled.span`
  font-size: 14px;
  color: ${({ theme }) => theme.color.muted};
`;
const Eras = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 32px;
`;
const EraButton = styled.button`
  min-height: 44px;
  padding: 0 18px;
  border: 1px solid ${({ theme }) => theme.color.lineStrong};
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
  span {
    margin-left: 4px;
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 12px;
    opacity: 0.8;
  }
  &[aria-pressed="true"] {
    background: ${({ theme }) => theme.color.text};
    border-color: ${({ theme }) => theme.color.text};
    color: ${({ theme }) => theme.color.bg};
  }
  &:focus-visible {
    /* 초점 표시는 사이트 전체와 같은 파랑 3px(테마 focus). 강조색(빨강)은 큰 글자·도형에만 쓴다. */
    outline: 3px solid ${({ theme }) => theme.color.focus};
    outline-offset: 3px;
  }
`;
