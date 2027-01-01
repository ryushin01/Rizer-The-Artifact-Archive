// 감정 미션 한 편의 화면입니다. 왼쪽에 확대하는 사진, 오른쪽에 의뢰인의 말·단서·감정 버튼이 있습니다.

"use client";

import type { Artifact, Locale } from "@rizer/domain";
import Link from "next/link";
import { useRef, useState } from "react";
import styled from "styled-components";

import { media } from "@/shared/config";
import { useLocalePath, useMessages } from "@/shared/i18n";
import { safeStorage } from "@/shared/lib/safe-storage";
import { Button, IconArrowLeft, LinkButton, MonoLabel } from "@/shared/ui";

import { formatRecord, inspects, parseRecord, RECORD_KEY } from "../model/inspect";
import type { Mission } from "../model/missions";
import { ClueViewer, type ClueViewerHandle } from "./clue-viewer";

export function MissionView({
  mission,
  number,
  artifact,
  nextSlug,
  locale,
}: {
  mission: Mission;
  /** 몇 번째 의뢰인지(1부터) */
  number: number;
  artifact: Artifact;
  nextSlug?: string;
  locale: Locale;
}) {
  const t = useMessages().appraisal;
  const path = useLocalePath();
  const viewer = useRef<ClueViewerHandle>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  // 찾은 단서의 번호와, 마지막에 찾은 단서(화면 낭독기에 알릴 글), 내린 감정
  const [found, setFound] = useState<readonly number[]>([]);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const latest = mission.clues[found.at(-1) ?? -1];
  const right = answer === mission.genuine;
  const { source, image } = artifact;

  const judge = (genuine: boolean) => {
    setAnswer(genuine);
    const record = new Map(parseRecord(safeStorage.get(RECORD_KEY)));
    safeStorage.set(RECORD_KEY, formatRecord(record.set(mission.slug, genuine === mission.genuine)));
    // 누른 버튼이 사라지므로 결과 제목으로 초점을 옮깁니다(그려진 다음 프레임).
    requestAnimationFrame(() => resultRef.current?.focus());
  };

  return (
    <Layout>
      <ViewerColumn>
        {image ? (
          <ClueViewer
            ref={viewer}
            image={image}
            alt={`${t.viewer}: ${mission.look[locale]}`}
            onLook={(view) =>
              setFound((current) => {
                const fresh = mission.clues.flatMap((clue, i) => (!current.includes(i) && inspects(view, clue.region) ? [i] : []));
                return fresh.length ? [...current, ...fresh] : current;
              })
            }
          />
        ) : (
          <p role="alert">{t.unavailable}</p>
        )}
      </ViewerColumn>

      <Panel>
        <Back href={path("/appraisals")}>
          <IconArrowLeft width={16} />
          {t.back}
        </Back>
        <header>
          <MonoLabel $tone="accent">No. {number}</MonoLabel>
          <h1>{mission.title[locale]}</h1>
        </header>

        <section aria-labelledby="claim-title">
          <h2 id="claim-title">{t.claim}</h2>
          <blockquote>{mission.claim[locale]}</blockquote>
        </section>

        <section aria-labelledby="clues-title">
          <h2 id="clues-title">{t.clues}</h2>
          <p className="help">{t.clueHelp}</p>
          <Clues>
            {mission.clues.map((clue, i) => (
              <li key={clue.hint.ko} data-found={found.includes(i)}>
                <p>{clue.hint[locale]}</p>
                {found.includes(i) ? (
                  <p className="finding">{clue.finding[locale]}</p>
                ) : (
                  // 끌거나 확대하기 어려운 사람도 같은 단서를 볼 수 있게 자리로 바로 가는 버튼을 둡니다.
                  <Button
                    type="button"
                    $variant="ghost"
                    aria-label={t.goTo(clue.hint[locale])}
                    onClick={() => viewer.current?.zoomTo(clue.region)}
                  >
                    {t.go}
                  </Button>
                )}
              </li>
            ))}
          </Clues>
          <p className="help">{t.found(found.length, mission.clues.length)}</p>
          <p className="sr-only" role="status">
            {latest ? t.clueFound(latest.finding[locale]) : ""}
          </p>
        </section>

        <section aria-labelledby="judge-title">
          <h2 id="judge-title" ref={resultRef} tabIndex={-1}>
            {answer === null ? t.judge : right ? t.correct : t.incorrect}
          </h2>
          {answer === null ? (
            <>
              <p className="help">{t.judgeHelp}</p>
              <Actions>
                <Button type="button" onClick={() => judge(true)}>
                  {t.genuine}
                </Button>
                <Button type="button" onClick={() => judge(false)}>
                  {t.notGenuine}
                </Button>
              </Actions>
            </>
          ) : (
            <Result>
              <p>{mission.verdict[locale]}</p>
              <dl>
                <dt>{t.source}</dt>
                <dd>
                  {source.objectTitle} · {[source.objectCulture, source.objectDate].filter(Boolean).join(", ")} · {source.institution}
                </dd>
              </dl>
              <Link href={path(`/artifacts/${artifact.slug}`)}>{t.artifact(artifact.title)}</Link>
              <Actions>
                {nextSlug && <LinkButton href={path(`/appraisals/${nextSlug}`)}>{t.next}</LinkButton>}
                <Button
                  type="button"
                  $variant="ghost"
                  onClick={() => {
                    setAnswer(null);
                    requestAnimationFrame(() => resultRef.current?.focus());
                  }}
                >
                  {t.again}
                </Button>
              </Actions>
            </Result>
          )}
        </section>
      </Panel>
    </Layout>
  );
}

const Layout = styled.div`
  display: grid;
  ${media.md} {
    grid-template-columns: minmax(0, 1.4fr) minmax(360px, 1fr);
  }
`;
const ViewerColumn = styled.div`
  padding: 12px;
  ${media.md} {
    padding: 20px;
  }
`;
const Panel = styled.div`
  display: grid;
  gap: 36px;
  align-content: start;
  padding: 16px 16px 140px;
  ${media.md} {
    padding: 40px 40px 160px 8px;
  }
  h1 {
    margin-top: 12px;
    font-family: ${({ theme }) => theme.font.display};
    font-size: clamp(32px, 4vw, 54px);
    font-weight: 400;
    line-height: 1.15;
  }
  h2 {
    margin-bottom: 14px;
    font-size: 15px;
    font-weight: 700;
  }
  blockquote {
    font-size: 19px;
    line-height: 1.75;
  }
  .help {
    font-size: 14px;
    line-height: 1.7;
    color: ${({ theme }) => theme.color.muted};
  }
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
const Clues = styled.ol`
  list-style: none;
  margin: 16px 0;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  li {
    display: grid;
    gap: 12px;
    justify-items: start;
    padding: 16px 0;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
  }
  .finding {
    padding-left: 14px;
    border-left: 2px solid ${({ theme }) => theme.color.accent};
    line-height: 1.75;
  }
`;
const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 14px;
`;
const Result = styled.div`
  display: grid;
  gap: 16px;
  padding: 22px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.md};
  background: linear-gradient(120deg, rgba(226, 40, 60, 0.18), rgba(40, 70, 200, 0.12));
  line-height: 1.8;
  dt {
    font-size: 13px;
    color: ${({ theme }) => theme.color.muted};
  }
  a {
    width: fit-content;
  }
`;
