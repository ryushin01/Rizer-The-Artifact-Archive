// 첫 화면의 전시실 목록입니다.

"use client";

import { galleryName, galleryOf } from "@rizer/domain";
import Link from "next/link";
import styled, { keyframes } from "styled-components";

import { media } from "@/shared/config";
import { useLocale, useLocalePath, useMessages, type Messages } from "@/shared/i18n";
import { Container, MonoLabel, SectionHeader } from "@/shared/ui";
import { pad2 } from "@/shared/lib/format";

import { REALM_NAMES_SHOWN, type RealmSummary } from "../model";

/** 전시실 목록. 궤도 선화가 천천히 돕니다(움직임을 끄면 멈춥니다). 전시실별 요약은 서버가 계산해 넘깁니다. */
export function Realms({ realms }: { realms: RealmSummary[] }) {
  const locale = useLocale();
  // 문구 가운데 이 섹션 것(t)과 "N점" 표기 함수(count)를 꺼냅니다.
  const { realms: t, count } = useMessages();
  const path = useLocalePath();
  return (
    <Section id="realms" aria-labelledby="realms-title">
      {/* 꾸밈 그림: 같은 타원을 30도씩 돌려 여섯 번 그려 궤도처럼 보이게 합니다. */}
      <Orbit aria-hidden viewBox="0 0 600 600">
        <g>
          {[0, 30, 60, 90, 120, 150].map((r) => (
            <ellipse key={r} cx="300" cy="300" rx="120" ry="280" transform={`rotate(${r} 300 300)`} />
          ))}
        </g>
        <circle cx="300" cy="300" r="6" />
      </Orbit>
      <Container>
        <SectionHeader index="02" label="Ten Realms" titleId="realms-title" title={t.title} description={t.description} />
        <List>
          {/* 전시실마다 그 전시실만 거른 아카이브로 가는 링크 하나 */}
          {realms.map((realm, i) => (
            <li key={realm.id}>
              <RealmLink href={path(`/artifacts?gallery=${realm.id}`)}>
                <MonoLabel $tone="accent">{pad2(i + 1)}</MonoLabel>
                <strong>{galleryName(realm.id, locale)}</strong>
                <MonoLabel>{galleryOf(realm.id).labelEn}</MonoLabel>
                <span className="names">{namesOf(realm, t)}</span>
                <span className="count">{count(realm.count)}</span>
              </RealmLink>
            </li>
          ))}
        </List>
      </Container>
    </Section>
  );
}

/** 전시실마다 앞의 몇 점만 이름을 보이고 나머지는 개수로 줄입니다. 유물이 없으면 "준비 중" 문구 */
function namesOf({ count, names }: RealmSummary, t: Messages["realms"]) {
  if (!count) return t.soon;
  const shown = names.join(" · ");
  return count > REALM_NAMES_SHOWN ? t.more(shown, count - REALM_NAMES_SHOWN) : shown;
}

// 한 바퀴 도는 움직임(120초에 한 바퀴)
const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const Section = styled.section`
  position: relative;
  overflow: hidden;
  padding: 140px 0;
  background: linear-gradient(180deg, ${({ theme }) => theme.color.bg}, #0c1024 40%, #0b0d1c 70%, ${({ theme }) => theme.color.bg});
  scroll-margin-top: 24px;
`;
const Orbit = styled.svg`
  position: absolute;
  right: -10%;
  top: 50%;
  width: min(90vw, 760px);
  transform: translateY(-50%);
  opacity: 0.5;
  ellipse {
    fill: none;
    stroke: rgba(244, 242, 238, 0.35);
    stroke-width: 0.8;
  }
  circle {
    fill: ${({ theme }) => theme.color.accent};
  }
  g {
    transform-box: view-box;
    transform-origin: 50% 50%;
    animation: ${spin} 120s linear infinite;
    ${media.reduced} {
      animation: none;
    }
  }
`;
const List = styled.ul`
  position: relative;
  list-style: none;
  display: grid;
  gap: 1px;
  margin-top: 56px;
  background: ${({ theme }) => theme.color.line};
  border-block: 1px solid ${({ theme }) => theme.color.line};
  ${media.md} {
    grid-template-columns: repeat(2, 1fr);
  }
`;
const RealmLink = styled(Link)`
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: baseline;
  gap: 4px 16px;
  padding: 28px 8px;
  height: 100%;
  background: rgba(8, 9, 18, 0.92);
  text-decoration: none;
  transition: background 0.3s;
  &:hover {
    background: rgba(30, 34, 70, 0.9);
  }
  strong {
    font-size: clamp(20px, 2vw, 26px);
  }
  .names {
    grid-column: 2 / -1;
    color: ${({ theme }) => theme.color.muted};
    font-size: 14px;
  }
  .count {
    grid-column: 3;
    grid-row: 1;
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 13px;
  }
  span:nth-of-type(2) {
    grid-column: 2;
  }
`;
