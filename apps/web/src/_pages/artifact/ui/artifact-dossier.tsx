// 유물 화면 오른쪽의 해설 패널입니다.

"use client";

import { galleryName, galleryOf, kindName, storyParagraphs, type Annotation, type Artifact, type ArtifactSummary } from "@rizer/domain";
import Link from "next/link";
import type { ReactNode } from "react";
import { useDispatch, useSelector } from "react-redux";
import styled from "styled-components";

import { ArtifactCard } from "@/entities/artifact";
import { CopyNoteLink, selected, selectTour } from "@/features/annotation-tour";
import { useLocale, useLocalePath, useMessages, yearLabel } from "@/shared/i18n";
import { media } from "@/shared/config";
import { pad2 } from "@/shared/lib/format";
import { IconArrowLeft, MonoLabel, RedDot } from "@/shared/ui";

import { CompareView } from "./compare-view";
/**
 * 유물 해설 패널: 이름·권능·기록, 주석 목록, 해설, 사진 속 실제 소장품(출처는 README), 같은 전시실의 유물.
 * 주석을 고르면 뷰어가 그 부분으로 확대하고, 고른 주석의 설명을 화면 낭독기에 알립니다.
 */
export function ArtifactDossier({
  artifact,
  annotations,
  related,
  lostStory,
  banner,
}: {
  artifact: Artifact;
  annotations: Annotation[];
  related: ArtifactSummary[];
  /** 사라진 유물 연재에서 이 유물을 다룬 회의 제목 */
  lostStory?: string;
  /** 맨 위에 둘 안내(초안 미리보기, 사본 안내) */
  banner?: ReactNode;
}) {
  const dispatch = useDispatch();
  // 지금 고른 주석(뷰어·투어와 같은 스토어 값을 봅니다)
  const { activeId } = useSelector(selectTour);
  const active = annotations.find((a) => a.id === activeId);
  const gallery = galleryOf(artifact.gallery);
  const { source } = artifact;
  const locale = useLocale();
  const { artifact: t, lost } = useMessages();
  const path = useLocalePath();
  const galleryLabel = galleryName(artifact.gallery, locale);
  // 영어판인데 이 유물의 내용이 아직 한국어인지. 그러면 해당 글에 lang="ko"를 답니다.
  const untranslated = locale === "en" && artifact.contentLang === "ko";

  return (
    <Wrap>
      {banner}
      <Back href={path("/artifacts")}>
        <IconArrowLeft width={16} />
        {t.back}
      </Back>
      <header>
        <MonoLabel $tone="accent">
          {gallery.labelEn} · {kindName(artifact.kind, locale)}
        </MonoLabel>
        <Title lang={untranslated ? "ko" : undefined}>{artifact.title}</Title>
        {/* 원어 이름은 여러 언어가 섞여 있어 언어를 "모름"(빈 lang)으로 둡니다. */}
        <Original lang="">{artifact.titleOriginal}</Original>
      </header>
      {untranslated && <p>{t.untranslated}</p>}

      <Power>
        <RedDot />
        <p lang={untranslated ? "ko" : undefined}>{artifact.power}</p>
      </Power>

      {/* dl·dt·dd: "이름 - 값" 쌍을 나타내는 목록 태그입니다. */}
      <Meta>
        <div>
          <dt>{t.owner}</dt>
          {/* 값이 비어 있으면 줄표를 보입니다. */}
          <dd>{artifact.owner || "—"}</dd>
        </div>
        <div>
          <dt>{t.maker}</dt>
          <dd>{artifact.maker || "—"}</dd>
        </div>
        <div>
          <dt>{t.firstRecord}</dt>
          <dd>
            {artifact.firstRecord}
            <small>{yearLabel(artifact.recordYear, locale)}</small>
          </dd>
        </div>
        <div>
          <dt>{t.gallery}</dt>
          <dd>
            <Link href={path(`/artifacts?gallery=${gallery.id}`)}>{galleryLabel}</Link>
          </dd>
        </div>
      </Meta>

      {/* 주석이 있을 때만 주석 목록을 그립니다. */}
      {annotations.length > 0 && (
        <Section aria-labelledby="notes-title">
          <h2 id="notes-title">
            {t.notes} <MonoLabel>{annotations.length}</MonoLabel>
          </h2>
          <Notes>
            {annotations.map((a, i) => (
              <li key={a.id}>
                <NoteButton
                  type="button"
                  // 고른 주석의 버튼은 눌린 상태로 알립니다. 다시 누르면 풉니다.
                  aria-pressed={a.id === activeId}
                  onClick={() => dispatch(selected(a.id === activeId ? null : a.id))}
                >
                  <span className="n">{pad2(i + 1)}</span>
                  <span className="t">{a.title}</span>
                </NoteButton>
                {/* 고른 주석의 설명과 "링크 복사"를 버튼 아래에 펼칩니다. */}
                {a.id === activeId && (
                  <NoteBody>
                    <p>{a.body}</p>
                    <CopyNoteLink />
                  </NoteBody>
                )}
              </li>
            ))}
          </Notes>
          {/* 고른 주석의 제목과 설명을 화면 낭독기에 알리는 영역(눈에는 보이지 않습니다). 처음부터 두어야 바뀐 내용이 읽힙니다. */}
          <p className="sr-only" role="status">
            {active ? `${active.title}. ${active.body}` : ""}
          </p>
        </Section>
      )}

      <Section aria-labelledby="story-title">
        <h2 id="story-title">{t.story}</h2>
        <Story lang={untranslated ? "ko" : undefined}>
          {/* 해설 본문을 빈 줄 기준으로 문단으로 나눠 그립니다. 문단은 순서가 바뀌지 않아 key로 번호를 써도 됩니다. */}
          {storyParagraphs(artifact.story).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </Story>
        {lostStory && <StoryLink href={path(`/lost/${artifact.slug}`)}>{lost.story(lostStory)}</StoryLink>}
      </Section>

      <Credit aria-labelledby="credit-title">
        <h2 id="credit-title">{t.credit}</h2>
        {/* 사진이 여러 소장품을 이어 붙인 합성이면 구성 소장품을 나열하고, 아니면 한 줄로 밝힙니다. */}
        {source.parts.length > 0 ? (
          <>
            <p>{t.composite(source.parts.length)}</p>
            <ul>
              {source.parts.map((part) => (
                <li key={part.objectId}>
                  <span>{part.objectTitle}</span>
                  <span>{provenance(part)}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>
            {t.photoBefore}
            {source.objectTitle}({provenance(source)}){t.photoAfter}
          </p>
        )}
      </Credit>

      {/* 같은 전시실의 다른 유물 */}
      {related.length > 0 && (
        <Section aria-labelledby="related-title">
          <RelatedHead>
            <h2 id="related-title">{t.related(galleryLabel)}</h2>
            {/* 지금 유물과 관련 유물 하나를 딥줌으로 나란히 보는 대화 상자(사진이 있을 때만) */}
            {artifact.image && (
              <CompareView
                current={{ slug: artifact.slug, title: artifact.title, imageAlt: artifact.imageAlt, image: artifact.image }}
                candidates={related}
              />
            )}
          </RelatedHead>
          <Related>
            {related.map((r) => (
              <li key={r.id}>
                <ArtifactCard artifact={r} morph />
              </li>
            ))}
          </Related>
        </Section>
      )}
    </Wrap>
  );
}

/** 실제 소장품의 문화권과 제작 시기를 "문화권, 시기"로 잇습니다. 비어 있는 쪽은 뺍니다(filter(Boolean)은 빈 글자열을 걸러 냅니다). */
const provenance = ({ objectCulture, objectDate }: { objectCulture: string; objectDate: string }) =>
  [objectCulture, objectDate].filter(Boolean).join(", ");

const Wrap = styled.div`
  display: grid;
  gap: 40px;
  align-content: start;
  padding: 24px 16px 140px;
  h2 {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
    font-weight: 700;
    margin-bottom: 16px;
  }
  ${media.md} {
    padding: 40px 40px 160px 8px;
  }
`;
const StoryLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  margin-top: 12px;
  text-underline-offset: 5px;
`;
const Back = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  width: fit-content;
  min-height: 44px;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 12px;
  letter-spacing: 0.1em;
  text-decoration: none;
  color: ${({ theme }) => theme.color.muted};
  &:hover {
    color: ${({ theme }) => theme.color.text};
  }
`;
// 유물 이름은 명판처럼 붓맛이 있는 송명(굵기 하나)으로 씁니다.
const Title = styled.h1`
  margin-top: 12px;
  font-family: ${({ theme }) => theme.font.display};
  font-size: clamp(36px, 4.4vw, 60px);
  font-weight: 400;
  line-height: 1.1;
  letter-spacing: -0.02em;
`;
const Original = styled.p`
  margin-top: 8px;
  font-family: ${({ theme }) => theme.font.display};
  font-size: 15px;
  color: ${({ theme }) => theme.color.muted};
`;
const Power = styled.div`
  display: flex;
  gap: 14px;
  align-items: baseline;
  padding: 20px 22px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: linear-gradient(120deg, rgba(226, 40, 60, 0.18), rgba(40, 70, 200, 0.12));
  border: 1px solid ${({ theme }) => theme.color.line};
  p {
    font-size: 18px;
    line-height: 1.55;
  }
`;
const Meta = styled.dl`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1px;
  background: ${({ theme }) => theme.color.line};
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.md};
  overflow: hidden;
  div {
    padding: 16px;
    background: ${({ theme }) => theme.color.bg};
  }
  dt {
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 11px;
    letter-spacing: 0.12em;
    color: ${({ theme }) => theme.color.muted};
  }
  dd {
    margin-top: 4px;
    font-size: 15px;
  }
  small {
    display: block;
    color: ${({ theme }) => theme.color.muted};
    font-size: 13px;
  }
`;
const Section = styled.section``;
/** 관련 유물 제목과 "나란히 보기" 버튼을 한 줄에. 좁으면 버튼이 아래로 내려갑니다. */
const RelatedHead = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  /* 제목의 아래 여백은 이 줄이 대신 가집니다(버튼과 세로 가운데를 맞추려고). */
  h2 {
    margin-bottom: 0;
  }
`;
const Notes = styled.ol`
  list-style: none;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  li {
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
  }
`;
const NoteButton = styled.button`
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-height: 52px;
  padding: 12px 4px;
  border: 0;
  background: none;
  text-align: left;
  cursor: pointer;
  .n {
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 12px;
    color: ${({ theme }) => theme.color.accentText};
  }
  .t {
    font-size: 16px;
  }
  &[aria-pressed="true"] .t {
    font-weight: 700;
  }
  &:hover .t {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
`;
const NoteBody = styled.div`
  display: grid;
  gap: 12px;
  justify-items: start;
  padding: 0 4px 18px 40px;
  color: ${({ theme }) => theme.color.muted};
  font-size: 15px;
`;
const Story = styled.div`
  display: grid;
  gap: 18px;
  font-size: 17px;
  line-height: 1.85;
  p {
    max-width: 38em;
  }
`;
const Credit = styled.section`
  display: grid;
  gap: 10px;
  padding: 20px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.surface};
  font-size: 14px;
  color: ${({ theme }) => theme.color.muted};
  h2 {
    margin-bottom: 0;
    color: ${({ theme }) => theme.color.text};
  }
  a {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: ${({ theme }) => theme.color.text};
    text-underline-offset: 3px;
  }
  ul {
    list-style: none;
    display: grid;
    gap: 8px;
  }
  li {
    display: grid;
  }
`;
const Related = styled.ul`
  list-style: none;
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
`;
