// 감정 의뢰 목록과 미션 한 편의 서버 컴포넌트입니다. 사진은 유물 자료에서 읽어 옵니다.

import type { Locale } from "@rizer/domain";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getArtifact, getArtifacts } from "@/shared/api/index.server";
import { localePath, MESSAGES } from "@/shared/i18n";
import { Container } from "@/shared/ui";

import { missionOf, MISSIONS } from "../model/missions";
import { MissionList } from "./mission-list";
import { MissionView } from "./mission-view";

const listMetadata = (locale: Locale): Metadata => ({
  title: MESSAGES[locale].appraisal.title,
  description: MESSAGES[locale].appraisal.description,
  alternates: { canonical: localePath(locale, "/appraisals"), languages: { ko: "/appraisals", en: "/en/appraisals" } },
});
export const metadata = listMetadata("ko");
export const metadataEn = listMetadata("en");

async function List({ locale }: { locale: Locale }) {
  const { items } = await getArtifacts({ locale });
  const images = new Map(items.map((artifact) => [artifact.slug, artifact.image]));
  return (
    <MissionList
      locale={locale}
      missions={MISSIONS.map(({ slug, title, claim }) => ({ slug, title, claim, image: images.get(slug) ?? null }))}
    />
  );
}

/** 감정 의뢰 목록 */
export function AppraisalsPage({ locale = "ko" }: { locale?: Locale }) {
  return (
    <main id="main" tabIndex={-1}>
      <Container>
        <Suspense fallback={<p style={{ padding: 40 }}>{MESSAGES[locale].archive.loading}</p>}>
          <List locale={locale} />
        </Suspense>
      </Container>
    </main>
  );
}
export const AppraisalsPageEn = () => <AppraisalsPage locale="en" />;

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => MISSIONS.map(({ slug }) => ({ slug }));

async function missionMetadata({ params }: Props, locale: Locale): Promise<Metadata> {
  const { slug } = await params;
  const mission = missionOf(slug);
  if (!mission) return { title: { absolute: MESSAGES[locale].notFound.pageTitle } };
  return {
    title: mission.title[locale],
    description: mission.claim[locale],
    alternates: {
      canonical: localePath(locale, `/appraisals/${slug}`),
      languages: { ko: `/appraisals/${slug}`, en: `/en/appraisals/${slug}` },
    },
  };
}
export const generateMetadata = (props: Props) => missionMetadata(props, "ko");
export const generateMetadataEn = (props: Props) => missionMetadata(props, "en");

async function Content({ params, locale }: Props & { locale: Locale }) {
  const { slug } = await params;
  const index = MISSIONS.findIndex((item) => item.slug === slug);
  const mission = MISSIONS[index];
  if (!mission) notFound();
  const detail = await getArtifact(slug, locale);
  // 사진을 읽지 못하면 감정할 수 없으므로 안내만 둡니다(사본도 없는 드문 경우).
  if (!detail || detail === "offline") return <p style={{ padding: 40 }}>{MESSAGES[locale].appraisal.unavailable}</p>;
  return (
    <MissionView
      // 미션이 바뀌면 찾은 단서와 감정을 처음부터 다시 시작합니다.
      key={slug}
      mission={mission}
      number={index + 1}
      artifact={detail.artifact}
      nextSlug={MISSIONS[index + 1]?.slug}
      locale={locale}
    />
  );
}

/** 감정 미션 한 편 */
export function MissionPage({ params, locale = "ko" }: Props & { locale?: Locale }) {
  return (
    <main id="main" tabIndex={-1}>
      <Suspense fallback={<p style={{ padding: 40 }}>{MESSAGES[locale].artifact.loading}</p>}>
        <Content params={params} locale={locale} />
      </Suspense>
    </main>
  );
}
export const MissionPageEn = (props: Props) => <MissionPage {...props} locale="en" />;
