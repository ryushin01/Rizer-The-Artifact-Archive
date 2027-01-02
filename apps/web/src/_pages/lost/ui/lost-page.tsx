// 사라진 유물 연재의 목록과 한 회의 서버 컴포넌트입니다. 글은 연재 자료에서, 사진은 유물 자료에서 읽습니다.

import type { Locale } from "@rizer/domain";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LOST_STORIES, lostStoryOf } from "@/entities/lost";
import { getArtifact, getArtifacts } from "@/shared/api/index.server";
import { localePath, MESSAGES } from "@/shared/i18n";

import { LostList } from "./lost-list";
import { LostStoryView } from "./lost-story-view";

const alternates = (locale: Locale, path: string): Metadata["alternates"] => ({
  canonical: localePath(locale, path),
  languages: { ko: path, en: localePath("en", path) },
});
const listMetadata = (locale: Locale): Metadata => ({
  title: MESSAGES[locale].lost.title,
  description: MESSAGES[locale].lost.description,
  alternates: alternates(locale, "/lost"),
});
export const metadata = listMetadata("ko");
export const metadataEn = listMetadata("en");

async function List({ locale }: { locale: Locale }) {
  const { items } = await getArtifacts({ locale });
  const artifacts = new Map(items.map((artifact) => [artifact.slug, artifact]));
  return (
    <LostList
      // 화면에는 그 언어의 글만 넘겨 다른 언어의 글이 페이지에 실리지 않게 합니다.
      stories={LOST_STORIES.map(({ slug, title, lead }) => ({
        slug,
        title: title[locale],
        lead: lead[locale],
        name: artifacts.get(slug)?.title ?? "",
        image: artifacts.get(slug)?.image ?? null,
      }))}
    />
  );
}

/** 연재 목록 */
export function LostPage({ locale = "ko" }: { locale?: Locale }) {
  return (
    <main id="main" tabIndex={-1}>
      <Suspense fallback={<p style={{ padding: 40 }}>{MESSAGES[locale].archive.loading}</p>}>
        <List locale={locale} />
      </Suspense>
    </main>
  );
}
export const LostPageEn = () => <LostPage locale="en" />;

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => LOST_STORIES.map(({ slug }) => ({ slug }));

async function storyMetadata({ params }: Props, locale: Locale): Promise<Metadata> {
  const { slug } = await params;
  const story = lostStoryOf(slug);
  if (!story) return { title: { absolute: MESSAGES[locale].notFound.pageTitle } };
  return { title: story.title[locale], description: story.lead[locale], alternates: alternates(locale, `/lost/${slug}`) };
}
export const generateMetadata = (props: Props) => storyMetadata(props, "ko");
export const generateMetadataEn = (props: Props) => storyMetadata(props, "en");

async function Content({ params, locale }: Props & { locale: Locale }) {
  const { slug } = await params;
  const story = lostStoryOf(slug);
  if (!story) notFound();
  const index = LOST_STORIES.indexOf(story);
  const detail = await getArtifact(slug, locale);
  const near = (step: number) => {
    const other = LOST_STORIES[index + step];
    return other && { slug: other.slug, title: other.title[locale] };
  };
  return (
    <LostStoryView
      slug={slug}
      number={index + 1}
      total={LOST_STORIES.length}
      title={story.title[locale]}
      lead={story.lead[locale]}
      body={story.body.map((text) => text[locale])}
      trail={story.trail.map(({ when, what }) => ({ when: when[locale], what: what[locale] }))}
      question={story.question[locale]}
      sources={story.sources[locale]}
      // 유물을 읽지 못해도 글은 그대로 읽을 수 있습니다(사진과 유물 링크만 빠짐).
      artifact={detail && detail !== "offline" ? detail.artifact : null}
      previous={near(-1)}
      next={near(1)}
    />
  );
}

/** 연재 한 회 */
export function LostStoryPage({ params, locale = "ko" }: Props & { locale?: Locale }) {
  return (
    <main id="main" tabIndex={-1}>
      <Suspense fallback={<p style={{ padding: 40 }}>{MESSAGES[locale].artifact.loading}</p>}>
        <Content params={params} locale={locale} />
      </Suspense>
    </main>
  );
}
export const LostStoryPageEn = (props: Props) => <LostStoryPage {...props} locale="en" />;
