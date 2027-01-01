// 유물 상세 화면의 서버 컴포넌트입니다. 유물 하나를 읽어 뷰어와 해설 패널에 넘깁니다.

import type { Locale } from "@rizer/domain";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";

import { lostStoryOf } from "@/entities/lost";
import { TourSync } from "@/features/annotation-tour";
import { RememberVisit } from "@/features/recently-viewed";
import { getArtifact, getArtifacts } from "@/shared/api/index.server";
import { isStaticDemo, siteUrl } from "@/shared/config";
import { localePath, MESSAGES } from "@/shared/i18n";
import { SnapshotNotice } from "@/shared/ui";

import { artifactStructuredData, jsonLdText } from "../model/structured-data";
import { ArtifactDossier } from "./artifact-dossier";
import { DeepZoomViewer } from "./deep-zoom-viewer";
import { PreviewBanner } from "./preview-banner";

import { ArtifactLayout, Offline, ViewerColumn } from "./artifact-layout";

// Next.js 16에서 params(주소의 [slug])는 Promise입니다.
type Props = { params: Promise<{ slug: string }> };
type LocaleProps = Props & { locale?: Locale };

/** 공개 유물을 모두 미리 그립니다. 새로 공개한 유물은 요청 때 그리고 캐시합니다. 목록을 읽지 못하면 한 점만이라도 넣습니다(빈 배열이면 빌드가 실패합니다). */
export async function generateStaticParams() {
  const { items } = await getArtifacts();
  return items.length ? items.map((a) => ({ slug: a.slug })) : [{ slug: "excalibur" }];
}

/** 정적 데모는 유물마다 공유 이미지를 빌드 때 파일로 만듭니다(서버 모드는 요청 때 그리고 캐시합니다). */
export const generateOgParams = isStaticDemo ? generateStaticParams : undefined;

/** 유물 화면의 메타데이터(<title>, 설명, 공유 정보, 다른 언어판 주소) */
async function metadataFor({ params }: Props, locale: Locale): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getArtifact(slug, locale);
  // 없는 유물: 제목을 "없는 화면"으로. `absolute`는 사이트 이름을 뒤에 붙이지 않고 그대로 씁니다.
  if (!detail) return { title: { absolute: MESSAGES[locale].notFound.pageTitle } };
  // 관리 화면에도 사본에도 닿지 못했을 때: 일반적인 제목만 둡니다.
  if (detail === "offline") return { title: MESSAGES[locale].meta.artifactFallback };
  const { artifact } = detail;
  return {
    // 초안 미리보기는 검색 엔진에 남기지 않습니다.
    ...(detail.preview && { robots: { index: false, follow: false } }),
    title: artifact.title,
    description: `${artifact.summary} ${artifact.power}`,
    openGraph: {
      title: `${artifact.title} · Rizer Archive`,
      description: artifact.summary,
    },
    alternates: {
      // 이 화면의 대표 주소(검색 엔진이 같은 내용의 여러 주소를 하나로 묶습니다)
      canonical: localePath(locale, `/artifacts/${slug}`),
      languages: { ko: `/artifacts/${slug}`, en: `/en/artifacts/${slug}` },
    },
  };
}

// 언어별 라우트 파일이 각각 내보냅니다.
export const generateMetadata = (props: Props) => metadataFor(props, "ko");
export const generateMetadataEn = (props: Props) => metadataFor(props, "en");

/** 유물을 읽어 그리는 부분. Suspense 안에서 기다립니다. */
async function Content({ params, locale = "ko" }: LocaleProps) {
  const { slug } = await params;
  const detail = await getArtifact(slug, locale);
  // 닿지 못했으면 안내 화면, 없으면 404
  if (detail === "offline") return <Offline />;
  if (!detail) notFound();
  const { artifact, annotations, related } = detail;
  return (
    <ArtifactLayout>
      {/* 구조화 데이터는 JSON 문자열로 넣습니다(큐레이터가 쓴 글의 <는 jsonLdText가 이스케이프합니다). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdText(artifactStructuredData(artifact, locale, siteUrl())) }}
      />
      {/* 주석 순서를 스토어에 넣는 컴포넌트. 유물이 바뀌면 key로 새로 만듭니다. */}
      <TourSync key={artifact.id} ids={annotations.map((a) => a.id)} />
      {/* 이 유물을 "최근 본 유물"에 기록합니다(이 브라우저에만, 화면에는 아무것도 그리지 않음). */}
      <RememberVisit slug={artifact.slug} title={artifact.title} />
      <ViewerColumn>
        {artifact.image ? (
          // 사진이 있으면 딥줌 뷰어를, 없으면 "준비 중" 문구를 그립니다. 사진이 바뀌면 key로 뷰어를 새로 만듭니다.
          <DeepZoomViewer
            key={artifact.image.dziUrl}
            title={artifact.title}
            image={artifact.image}
            imageAlt={artifact.imageAlt}
            annotations={annotations}
            transitionKey={artifact.slug}
          />
        ) : (
          <p>{MESSAGES[locale].artifact.preparing}</p>
        )}
      </ViewerColumn>
      <ArtifactDossier
        artifact={artifact}
        annotations={annotations}
        related={related}
        // 연재에서 다룬 유물이면 해설 아래에서 그 회로 잇습니다.
        lostStory={lostStoryOf(slug)?.title[locale]}
        // 해설 패널 맨 위의 안내: 초안 미리보기 안내가 먼저이고, 아니면 사본 안내
        banner={
          detail.preview ? (
            // 미리보기를 끝내면 갈 곳: 공개 유물이면 그 화면, 비공개면 아카이브
            <PreviewBanner exitTo={localePath(locale, artifact.status === "published" ? `/artifacts/${artifact.slug}` : "/artifacts")} />
          ) : (
            detail.offline && <SnapshotNotice />
          )
        }
      />
    </ArtifactLayout>
  );
}

/** 유물 상세 화면. `{ locale = "ko", ...props }`는 locale만 꺼내고 나머지를 props로 모읍니다. */
export function ArtifactPage({ locale = "ko", ...props }: LocaleProps) {
  return (
    <main id="main" tabIndex={-1}>
      <Suspense fallback={<p style={{ padding: 40 }}>{MESSAGES[locale].artifact.loading}</p>}>
        {/*
          화면 전환 중에 내용이 아직 준비되지 않았으면(유물 화면의 자바스크립트를 처음 받는 때 등) 위의 "불러오는 중"이 먼저 보입니다.
          그때는 카드 사진이 뷰어로 커지는 연출 대신, 내용이 도착하는 순간 흐릿하게 나타나게 합니다(Suspense 드러내기).
          enter="page"는 화면 전환과 같은 움직임(전역 스타일의 .page)이고, default="none"이라 다른 경우에는 움직이지 않습니다.
        */}
        <ViewTransition enter="page" default="none">
          <Content {...props} locale={locale} />
        </ViewTransition>
      </Suspense>
    </main>
  );
}

/** 영어판 */
export const ArtifactPageEn = (props: Props) => <ArtifactPage {...props} locale="en" />;
