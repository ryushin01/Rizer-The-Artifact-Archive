// 아카이브 화면의 서버 컴포넌트입니다. 주소의 조건으로 첫 묶음을 서버에서 읽어 그립니다.

import { type ArtifactQuery, type Locale, parseArtifactQuery } from "@rizer/domain";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ARCHIVE_PAGE_SIZE, ARCHIVE_URL_KEYS, ArchiveFilters, ArchiveHydrator } from "@/features/filter-archive";
import { RecentlyViewed } from "@/features/recently-viewed";
import { getArtifacts } from "@/shared/api/index.server";
import { MESSAGES } from "@/shared/i18n";
import { Container, SnapshotNotice } from "@/shared/ui";
import { ArchiveGrid } from "./archive-grid";

import { ArchiveHeader } from "./archive-header";
import { ArchiveLayout } from "./archive-layout";

// Next.js 16에서 searchParams는 Promise입니다. await로 풀어 씁니다.
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// 다른 언어판 주소와, 언어별 메타데이터(제목·설명)
const alternates = { languages: { ko: "/artifacts", en: "/en/artifacts" } };
export const metadata: Metadata = { title: MESSAGES.ko.meta.archiveTitle, description: MESSAGES.ko.meta.archiveDescription, alternates };
export const metadataEn: Metadata = { title: MESSAGES.en.meta.archiveTitle, description: MESSAGES.en.meta.archiveDescription, alternates };

// 같은 이름의 쿼리가 여러 번 오면(?q=a&q=b) 배열로 들어옵니다. 첫 값만 씁니다.
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** 화면 주소의 조건(검색어·전시실·종류·정렬). 잘못된 값만 버리고 나머지는 지킵니다. */
function parseQuery(params: Record<string, string | string[] | undefined>): ArtifactQuery {
  return parseArtifactQuery(Object.fromEntries(ARCHIVE_URL_KEYS.map((key) => [key, one(params[key])])));
}

/** 조건에 맞는 첫 묶음을 읽어 스토어에 넣고(ArchiveHydrator) 검색 영역과 격자를 그립니다. */
async function Results({ searchParams, locale }: Props & { locale: Locale }) {
  const parsed = parseQuery(await searchParams);
  // 한국어는 기본값이라 조건에 언어를 넣지 않습니다(캐시 키가 갈리지 않게).
  const query: ArtifactQuery = locale === "ko" ? parsed : { ...parsed, locale };
  const { items, total, offline } = await getArtifacts({ ...query, limit: ARCHIVE_PAGE_SIZE });
  return (
    <>
      {offline && <SnapshotNotice />}
      {/* key에 조건을 넣어, 주소의 조건이 바뀌면 새로 마운트해 스토어를 다시 채웁니다. */}
      <ArchiveHydrator
        key={JSON.stringify(query)}
        query={query}
        items={items}
        total={total}
        // 사본에서도 찾지 못해 빈 목록이면 "결과 없음"이 아니라 오류로 보여 줍니다.
        error={offline && !items.length ? MESSAGES[locale].archive.loadError : undefined}
      />
      <ArchiveFilters key={`f-${JSON.stringify(query)}`} />
      <ArchiveGrid />
    </>
  );
}

/** 아카이브 화면 */
export function ArchivePage({ searchParams, locale = "ko" }: Props & { locale?: Locale }) {
  return (
    <main id="main" tabIndex={-1}>
      <Container>
        <ArchiveHeader />
        <ArchiveLayout>
          {/* 목록을 기다리는 동안 머리(ArchiveHeader)는 먼저 보이고, 이 자리에는 "불러오는 중" 문구가 나옵니다. */}
          <Suspense fallback={<p>{MESSAGES[locale].archive.loading}</p>}>
            <Results searchParams={searchParams} locale={locale} />
          </Suspense>
          {/* 최근 본 유물(브라우저에만 저장). 결과 아래에 두어 나중에 나타나도 위쪽 내용을 밀지 않습니다. */}
          <RecentlyViewed />
        </ArchiveLayout>
      </Container>
    </main>
  );
}

/** 영어판 */
export const ArchivePageEn = (props: Props) => <ArchivePage {...props} locale="en" />;
