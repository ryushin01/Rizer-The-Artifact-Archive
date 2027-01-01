// 사라진 유물 연재 한 회의 화면입니다. 글, 마지막으로 본 기록, 남은 물음, 기댄 문헌 순서로 읽습니다.

"use client";

import type { Artifact } from "@rizer/domain";
import Link from "next/link";
import styled from "styled-components";

import { media } from "@/shared/config";
import { useLocalePath, useMessages } from "@/shared/i18n";
import { Container, IconArrowLeft, LinkButton, MonoLabel } from "@/shared/ui";

import { Photo } from "./photo";

type Neighbor = { slug: string; title: string } | undefined;

export function LostStoryView({
  slug,
  number,
  total,
  title,
  lead,
  body,
  trail,
  question,
  sources,
  artifact,
  previous,
  next,
}: {
  slug: string;
  number: number;
  total: number;
  title: string;
  lead: string;
  body: string[];
  trail: { when: string; what: string }[];
  question: string;
  sources: string;
  artifact: Artifact | null;
  previous: Neighbor;
  next: Neighbor;
}) {
  const t = useMessages().lost;
  const path = useLocalePath();
  return (
    <Container>
      <Back href={path("/lost")}>
        <IconArrowLeft width={16} />
        {t.back}
      </Back>
      <Grid>
        <article>
          <header>
            <MonoLabel $tone="accent">
              {t.episode(number)} / {total}
            </MonoLabel>
            <h1>{title}</h1>
            <p className="lead">{lead}</p>
          </header>
          <div className="body">
            {body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <section aria-labelledby="trail-title">
            <h2 id="trail-title">{t.trail}</h2>
            <Trail>
              {trail.map(({ when, what }) => (
                <li key={when}>
                  <span className="when">{when}</span>
                  <span>{what}</span>
                </li>
              ))}
            </Trail>
          </section>
          <section aria-labelledby="question-title" className="question">
            <h2 id="question-title">{t.question}</h2>
            <p>{question}</p>
          </section>
          <section aria-labelledby="sources-title">
            <h2 id="sources-title">{t.sources}</h2>
            <p className="sources">{sources}</p>
          </section>
        </article>
        {artifact && (
          <aside aria-label={t.artifact}>
            {artifact.image && (
              <figure>
                <Photo image={artifact.image} size="preview" alt={artifact.imageAlt} eager />
                {/* 사라진 물건이라 사진이 없습니다. 무엇을 대신 찍은 사진인지 꼭 밝힙니다. */}
                <figcaption>{t.standIn(artifact.source.objectTitle, artifact.source.institution)}</figcaption>
              </figure>
            )}
            <LinkButton href={path(`/artifacts/${slug}`)}>{t.open(artifact.title)}</LinkButton>
          </aside>
        )}
      </Grid>
      <Nearby aria-label={t.nearby}>
        {previous && (
          <Link href={path(`/lost/${previous.slug}`)}>
            <small>{t.previous}</small>
            <span>{previous.title}</span>
          </Link>
        )}
        {next && (
          <Link href={path(`/lost/${next.slug}`)} className="next">
            <small>{t.next}</small>
            <span>{next.title}</span>
          </Link>
        )}
      </Nearby>
    </Container>
  );
}

const Back = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  margin-top: 32px;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 12px;
  letter-spacing: 0.1em;
  text-decoration: none;
  color: ${({ theme }) => theme.color.muted};
  &:hover {
    color: ${({ theme }) => theme.color.text};
  }
`;
const Grid = styled.div`
  display: grid;
  gap: 48px;
  padding: 24px 0 72px;
  ${media.lg} {
    grid-template-columns: minmax(0, 1.5fr) minmax(300px, 1fr);
    gap: 80px;
  }
  article {
    display: grid;
    gap: 48px;
    align-content: start;
    max-width: 44em;
    /* 영어는 글자 폭이 좁아 같은 너비에 글자가 너무 많이 들어갑니다. */
    &:lang(en) {
      max-width: 36em;
    }
  }
  h1 {
    margin: 14px 0 20px;
    font-family: ${({ theme }) => theme.font.display};
    font-size: clamp(36px, 5.5vw, 72px);
    font-weight: 400;
    line-height: 1.12;
    text-wrap: balance;
  }
  h2 {
    margin-bottom: 14px;
    font-size: 15px;
    font-weight: 700;
  }
  .lead {
    font-size: 19px;
    line-height: 1.75;
    color: ${({ theme }) => theme.color.muted};
  }
  .body {
    display: grid;
    gap: 1.4em;
    font-size: 17px;
    line-height: 1.95;
    text-wrap: pretty;
  }
  .question p {
    font-size: clamp(20px, 2.4vw, 27px);
    line-height: 1.6;
    text-wrap: balance;
  }
  .sources {
    font-size: 15px;
    line-height: 1.8;
    color: ${({ theme }) => theme.color.muted};
  }
  aside {
    display: grid;
    gap: 20px;
    align-content: start;
    justify-items: start;
  }
  figure {
    width: 100%;
  }
  img {
    width: 100%;
    height: auto;
    max-height: 70svh;
    object-fit: contain;
    border-radius: ${({ theme }) => theme.radius.md};
  }
  figcaption {
    margin-top: 12px;
    font-size: 14px;
    line-height: 1.7;
    color: ${({ theme }) => theme.color.muted};
  }
`;
const Trail = styled.ol`
  list-style: none;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  li {
    display: grid;
    gap: 4px;
    padding: 14px 0;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
    line-height: 1.75;
    ${media.md} {
      grid-template-columns: 11em minmax(0, 1fr);
      gap: 20px;
    }
  }
  .when {
    color: ${({ theme }) => theme.color.muted};
  }
`;
const Nearby = styled.nav`
  display: grid;
  gap: 12px;
  padding: 24px 0 160px;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  ${media.md} {
    grid-template-columns: 1fr 1fr;
  }
  a {
    display: grid;
    gap: 6px;
    min-height: 44px;
    text-decoration: none;
  }
  /* 밑줄은 작은 이름표를 빼고 제목에만 긋습니다. */
  span {
    text-decoration: underline;
    text-underline-offset: 5px;
  }
  small {
    font-size: 13px;
    color: ${({ theme }) => theme.color.muted};
  }
  .next {
    ${media.md} {
      grid-column: 2;
      text-align: right;
    }
  }
`;
