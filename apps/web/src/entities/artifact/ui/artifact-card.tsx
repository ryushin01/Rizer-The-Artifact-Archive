// 유물 카드입니다. 아카이브 격자, 첫 화면의 컬렉션, 상세 화면의 관련 유물이 함께 씁니다.

"use client";

import { galleryOf, imageSources, kindName, recoverBrokenImage, showNextImage, type ArtifactSummary } from "@rizer/domain";
import Link from "next/link";
import { useId } from "react";
import styled from "styled-components";

import { useLocale, useLocalePath, useMessages, yearLabel } from "@/shared/i18n";
import { pad2 } from "@/shared/lib/format";
import { MonoLabel } from "@/shared/ui";

/**
 * 유물 카드. 카드 전체가 링크이고 이름이 링크 텍스트입니다(KWCAG 6.4.3).
 * 미리보기 위에 흐린 저해상도 이미지(LQIP)를 먼저 깔아 둡니다.
 * 검색어가 주석에서 맞았으면(matchedNote) 그 주석을 한 줄로 보이고, 링크가 그 주석으로 바로 엽니다(?note=N).
 * 그 줄은 링크의 설명(aria-describedby)으로도 읽힙니다.
 * priority: 화면 맨 위의 카드는 사진을 바로 받고(eager), 나머지는 보일 때 받습니다(lazy).
 */
export function ArtifactCard({ artifact, priority = false }: { artifact: ArtifactSummary; priority?: boolean }) {
  const { image, matchedNote } = artifact;
  const locale = useLocale();
  const t = useMessages().card;
  const path = useLocalePath();
  const noteId = useId();
  // 카드의 링크. 주석에서 맞은 검색 결과면 그 주석 번호를 쿼리로 붙입니다.
  const href = path(`/artifacts/${artifact.slug}${matchedNote ? `?note=${matchedNote.number}` : ""}`);
  return (
    // 영어판인데 내용이 아직 한국어인 유물은 lang="ko"를 달아 화면 낭독기가 한국어로 읽게 합니다.
    <Card lang={locale === "en" && artifact.contentLang === "ko" ? "ko" : undefined}>
      {/* 사진이 오기 전에 대표 색과 흐린 저해상도 이미지를 바탕으로 깔아 둡니다(값이 유물마다 달라 인라인 스타일로 넣습니다). */}
      <Media style={{ backgroundColor: image?.dominantColor, backgroundImage: image ? `url(${image.lqip})` : undefined }}>
        {/* 카드는 넓어야 340px이라 긴 변 960px 썸네일로 충분합니다(썸네일이 없던 때 올린 이미지는 미리보기). */}
        {image && (
          // eslint-disable-next-line @next/next/no-img-element -- 타일 서버의 미리보기라 next/image 최적화를 거치지 않는다
          <img
            // 이미지가 바뀌면 새 요소로 그려 미리보기로 바꾼 표시(data-fallback)도 처음부터 다시 씁니다.
            key={`${image.thumbUrl ?? ""}|${image.previewUrl}`}
            src={image.thumbUrl ?? image.previewUrl}
            // 썸네일을 받지 못하면(없는 파일, 이미지 저장소 끊김) 미리보기로, 그것도 안 되면 흐린 저해상도 이미지(LQIP)로 바꿔 그립니다.
            // 서버에서 그린 사진이 화면을 잇기 전에 이미 실패했으면 onError가 불리지 않으므로 처음 붙을 때 한 번 확인합니다.
            // ref에 함수를 넘기면 요소가 화면에 붙을 때 그 요소를 받아 실행됩니다(ref 콜백).
            ref={(img) => {
              if (img) recoverBrokenImage(img, imageSources(image, "thumb"));
            }}
            onError={(event) => showNextImage(event.currentTarget, imageSources(image, "thumb"))}
            alt={artifact.imageAlt}
            // 상세 화면의 딥줌 뷰어(data-zoom-enter-key)로 커지는 화면 전환의 출발점
            data-zoom-exit-key={artifact.slug}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            // 크기를 미리 알려 주면 사진이 오기 전에도 자리가 잡혀, 받은 뒤 화면이 밀리지 않습니다(CLS 방지).
            width={image.width}
            height={image.height}
          />
        )}
        <Gallery>
          <MonoLabel>{galleryOf(artifact.gallery).labelEn}</MonoLabel>
        </Gallery>
      </Media>
      <Body>
        <Title>
          {/* 링크의 이름은 유물 이름입니다. 주석에서 맞았으면 그 줄을 "설명"으로 이어 읽게 합니다. */}
          <Link href={href} aria-describedby={matchedNote ? noteId : undefined}>
            {artifact.title}
          </Link>
        </Title>
        <Original>{artifact.titleOriginal}</Original>
        {/* 검색어가 맞은 주석 한 줄(검색했을 때만) */}
        {matchedNote && (
          <MatchedNote id={noteId}>
            <MonoLabel $tone="accent">{t.note(pad2(matchedNote.number), matchedNote.title)}</MonoLabel>
          </MatchedNote>
        )}
        <Power>{artifact.power}</Power>
        <Meta>
          <MonoLabel>{kindName(artifact.kind, locale)}</MonoLabel>
          <MonoLabel>{t.firstRecord(yearLabel(artifact.recordYear, locale))}</MonoLabel>
        </Meta>
      </Body>
    </Card>
  );
}

const Card = styled.article`
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.surface};
  border: 1px solid ${({ theme }) => theme.color.line};
  overflow: hidden;
  transition:
    border-color 0.3s,
    transform 0.5s ${({ theme }) => theme.ease.out};
  &:hover {
    border-color: ${({ theme }) => theme.color.lineStrong};
    transform: translateY(-4px);
  }
  &:focus-within {
    outline: 3px solid ${({ theme }) => theme.color.focus};
    outline-offset: 3px;
  }
`;
const Media = styled.div`
  position: relative;
  aspect-ratio: 4 / 5;
  background-size: cover;
  background-position: center;
  overflow: hidden;
  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    padding: 8%;
    transition: transform 0.8s ${({ theme }) => theme.ease.out};
  }
  ${Card}:hover & img {
    transform: scale(1.06);
  }
`;
const Gallery = styled.div`
  position: absolute;
  top: 14px;
  left: 14px;
  padding: 4px 10px;
  border-radius: ${({ theme }) => theme.radius.pill};
  background: rgba(5, 5, 5, 0.72);
  backdrop-filter: blur(8px);
  span {
    color: ${({ theme }) => theme.color.text};
    font-size: 11px;
  }
`;
const Body = styled.div`
  display: grid;
  gap: 6px;
  padding: 18px 20px 20px;
  flex: 1;
  align-content: start;
`;
// 링크의 ::after를 카드 전체에 덮어, 카드 어디를 눌러도 링크가 눌리게 합니다(Card가 position: relative라 그 안을 채웁니다).
// 초점 표시는 링크가 아니라 카드 전체에 그립니다(Card의 :focus-within).
const Title = styled.h3`
  font-size: 20px;
  font-weight: 700;
  line-height: 1.3;
  a {
    text-decoration: none;
    /* 카드 전체를 누를 수 있게 링크 영역을 넓힌다. */
    &::after {
      content: "";
      position: absolute;
      inset: 0;
    }
    &:focus-visible {
      outline: none;
    }
  }
`;
const Original = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.muted};
`;
const MatchedNote = styled.p`
  margin-top: 4px;
`;
const Power = styled.p`
  margin-top: 6px;
  font-size: 14px;
  line-height: 1.6;
  color: ${({ theme }) => theme.color.text};
`;
const Meta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin-top: 10px;
`;
