// 사라진 유물 연재의 목록입니다. 사라진 순서대로 회를 늘어놓습니다.

"use client";

import type { DeepZoomImage } from "@rizer/domain";
import Link from "next/link";
import styled from "styled-components";

import { media } from "@/shared/config";
import { useLocalePath, useMessages } from "@/shared/i18n";
import { Container, Display, GlowBackdrop, MonoLabel } from "@/shared/ui";

import { Photo } from "./photo";

export type LostCard = { slug: string; title: string; lead: string; name: string; image: DeepZoomImage | null };

export function LostList({ stories }: { stories: LostCard[] }) {
  const t = useMessages().lost;
  const path = useLocalePath();
  return (
    <Container>
      <Header>
        <GlowBackdrop $intensity={0.45} />
        <div>
          <MonoLabel>{t.label}</MonoLabel>
          <Display as="h1" $size="lg">
            {t.title}
          </Display>
          <p>{t.lead}</p>
        </div>
      </Header>
      <List aria-label={t.list}>
        {stories.map(({ slug, title, lead, name, image }, i) => (
          <li key={slug}>
            <Link href={path(`/lost/${slug}`)}>
              {/* 바로 옆에 제목과 유물 이름이 글자로 있어 그림은 장식입니다. */}
              <span className="media">{image && <Photo image={image} size="thumb" alt="" eager={i < 3} />}</span>
              <span className="text">
                <MonoLabel $tone="accent">
                  {t.episode(i + 1)} · {name}
                </MonoLabel>
                <strong>{title}</strong>
                <span className="lead">{lead}</span>
              </span>
            </Link>
          </li>
        ))}
      </List>
    </Container>
  );
}

const Header = styled.header`
  position: relative;
  padding: 120px 0 48px;
  > div {
    position: relative;
    display: grid;
    gap: 18px;
  }
  p {
    max-width: 36em;
    color: ${({ theme }) => theme.color.muted};
  }
`;
const List = styled.ol`
  list-style: none;
  padding-bottom: 160px;
  li {
    border-top: 1px solid ${({ theme }) => theme.color.line};
  }
  a {
    display: grid;
    grid-template-columns: 88px minmax(0, 1fr);
    gap: 18px;
    align-items: center;
    padding: 20px 0;
    text-decoration: none;
    ${media.md} {
      grid-template-columns: 200px minmax(0, 1fr);
      gap: 40px;
      padding: 28px 0;
    }
    &:hover strong {
      text-decoration: underline;
      text-underline-offset: 5px;
    }
  }
  .media {
    display: block;
    aspect-ratio: 1;
    overflow: hidden;
    border-radius: ${({ theme }) => theme.radius.md};
    ${media.md} {
      aspect-ratio: 4 / 3;
    }
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .text {
    display: grid;
    gap: 8px;
  }
  strong {
    font-family: ${({ theme }) => theme.font.display};
    font-size: clamp(22px, 3vw, 38px);
    font-weight: 400;
    line-height: 1.25;
  }
  .lead {
    max-width: 40em;
    font-size: 15px;
    line-height: 1.7;
    color: ${({ theme }) => theme.color.muted};
  }
`;
