// 감정 의뢰 목록입니다. 이 브라우저에 남은 감정 기록을 함께 보여 줍니다.

"use client";

import { type DeepZoomImage, imageSources, type Locale, recoverBrokenImage, showNextImage } from "@rizer/domain";
import Link from "next/link";
import styled from "styled-components";

import { media } from "@/shared/config";
import { useLocalePath, useMessages } from "@/shared/i18n";
import { useClientValue } from "@/shared/lib/hooks";
import { safeStorage } from "@/shared/lib/safe-storage";
import { Display, GlowBackdrop, MonoLabel } from "@/shared/ui";

import { parseRecord, RECORD_KEY } from "../model/inspect";
import type { Mission } from "../model/missions";

export type MissionCard = Pick<Mission, "slug" | "title" | "claim"> & { image: DeepZoomImage | null };

export function MissionList({ missions, locale }: { missions: MissionCard[]; locale: Locale }) {
  const t = useMessages().appraisal;
  const path = useLocalePath();
  const record = parseRecord(useClientValue(() => safeStorage.get(RECORD_KEY), null));
  const done = missions.filter((mission) => record.has(mission.slug)).length;
  return (
    <>
      <Header>
        <GlowBackdrop $intensity={0.45} />
        <div>
          <MonoLabel>{t.label}</MonoLabel>
          <Display as="h1" $size="lg">
            {t.title}
          </Display>
          <p>{t.lead}</p>
          <p>{t.solved(done, missions.length)}</p>
        </div>
      </Header>
      <List aria-label={t.list}>
        {missions.map(({ slug, title, claim, image }, i) => {
          const right = record.get(slug);
          return (
            <li key={slug}>
              <Link href={path(`/appraisals/${slug}`)}>
                <span className="media" style={{ backgroundColor: image?.dominantColor }}>
                  {image && (
                    // eslint-disable-next-line @next/next/no-img-element -- 타일 서버의 미리보기라 next/image 최적화를 거치지 않는다
                    <img
                      src={image.thumbUrl ?? image.previewUrl}
                      ref={(img) => {
                        if (img) recoverBrokenImage(img, imageSources(image, "thumb"));
                      }}
                      onError={(event) => showNextImage(event.currentTarget, imageSources(image, "thumb"))}
                      // 바로 아래에 제목이 글자로 있어 그림은 장식입니다.
                      alt=""
                      width={image.width}
                      height={image.height}
                      loading={i < 2 ? "eager" : "lazy"}
                    />
                  )}
                </span>
                <MonoLabel $tone="accent">No. {i + 1}</MonoLabel>
                <strong>{title[locale]}</strong>
                <span className="claim">{claim[locale]}</span>
                <span className="state">{right === undefined ? t.open : right ? t.right : t.wrong}</span>
              </Link>
            </li>
          );
        })}
      </List>
    </>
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
  display: grid;
  gap: 40px 20px;
  padding-bottom: 160px;
  ${media.sm} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  ${media.lg} {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  a {
    display: grid;
    gap: 10px;
    align-content: start;
    height: 100%;
    text-decoration: none;
    &:hover strong {
      text-decoration: underline;
      text-underline-offset: 5px;
    }
  }
  .media {
    display: block;
    aspect-ratio: 4 / 5;
    overflow: hidden;
    border-radius: ${({ theme }) => theme.radius.md};
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  strong {
    font-family: ${({ theme }) => theme.font.display};
    font-size: 24px;
    font-weight: 400;
    line-height: 1.25;
  }
  .claim {
    font-size: 15px;
    line-height: 1.7;
    color: ${({ theme }) => theme.color.muted};
  }
  .state {
    font-size: 14px;
  }
`;
