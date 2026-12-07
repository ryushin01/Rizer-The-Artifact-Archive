// 첫 화면의 컬렉션(가로로 넘기는 유물 카드 목록)입니다.

"use client";

import type { ArtifactSummary } from "@rizer/domain";
import { useEffect, useRef, useState } from "react";
import styled from "styled-components";

import { ArtifactCard } from "@/entities/artifact";
import { media } from "@/shared/config";
import { useLocalePath, useMessages } from "@/shared/i18n";
import { Container, IconArrowLeft, IconArrowRight, IconButton, LinkButton, SectionHeader } from "@/shared/ui";

/**
 * 컬렉션 가로 목록. 손가락·트랙패드로 넘기거나 이전·다음 버튼을 씁니다.
 * 카드가 링크라 Tab으로도 차례로 지나가며, 초점을 받은 카드는 보이는 위치로 스크롤됩니다.
 */
export function Collection({ artifacts, total }: { artifacts: ArtifactSummary[]; total: number }) {
  const t = useMessages().collection;
  const path = useLocalePath();
  const trackRef = useRef<HTMLUListElement>(null);
  // 목록이 맨 앞·맨 끝에 닿았는지. 닿은 쪽 버튼을 끕니다.
  const [edge, setEdge] = useState({ start: true, end: false });

  // 목록이 가로로 스크롤될 때마다 끝에 닿았는지 다시 봅니다.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    // 8px의 여유를 두고 판단합니다(소수점 오차나 스냅 때문에 정확히 0이 아닐 수 있습니다).
    const update = () => setEdge({ start: track.scrollLeft < 8, end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 8 });
    update();
    track.addEventListener("scroll", update, { passive: true });
    return () => track.removeEventListener("scroll", update);
  }, []);

  // 보이는 너비의 80%만큼 넘깁니다. dir은 1(다음) 또는 -1(이전)만 받는 타입입니다.
  const scroll = (dir: 1 | -1) => trackRef.current?.scrollBy({ left: dir * trackRef.current.clientWidth * 0.8 });

  return (
    <Section id="collection" aria-labelledby="collection-title">
      <Container>
        <Head>
          <SectionHeader index="01" label="The Collection" titleId="collection-title" title={t.title} description={t.description} />
          <Arrows>
            <IconButton type="button" aria-label={t.prev} onClick={() => scroll(-1)} disabled={edge.start}>
              <IconArrowLeft />
            </IconButton>
            <IconButton type="button" aria-label={t.next} onClick={() => scroll(1)} disabled={edge.end}>
              <IconArrowRight />
            </IconButton>
          </Arrows>
        </Head>
      </Container>
      {/* 목록에 이름을 붙입니다. 카드 하나하나는 li입니다. */}
      <Track ref={trackRef} aria-label={t.list}>
        {artifacts.map((a) => (
          <li key={a.id}>
            <ArtifactCard artifact={a} />
          </li>
        ))}
      </Track>
      <Container>
        <LinkButton href={path("/artifacts")} $variant="ghost">
          {t.findAll(total)}
          <IconArrowRight width={18} />
        </LinkButton>
      </Container>
    </Section>
  );
}

const Section = styled.section`
  display: grid;
  gap: 40px;
  padding: 120px 0;
  scroll-margin-top: 24px;
`;
const Head = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 24px;
`;
const Arrows = styled.div`
  display: flex;
  gap: 8px;
`;
// scroll-snap으로 카드가 칸에 맞춰 멈추고, scroll-behavior: smooth로 버튼을 눌렀을 때 부드럽게 넘어갑니다.
const Track = styled.ul`
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: min(78vw, 340px);
  gap: 16px;
  list-style: none;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: 16px;
  padding: 8px 16px 16px;
  scroll-behavior: smooth;
  scrollbar-width: thin;
  li {
    scroll-snap-align: start;
  }
  ${media.md} {
    padding-inline: 40px;
    scroll-padding-inline: 40px;
  }
`;
