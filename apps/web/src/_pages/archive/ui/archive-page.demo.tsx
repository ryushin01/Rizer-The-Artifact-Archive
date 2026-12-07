// archive-page.tsx의 정적 데모용 짝입니다.

import { type ArtifactQuery, type Locale, parseArtifactQuery } from "@rizer/domain";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ARCHIVE_PAGE_SIZE, ArchiveFiltersFromUrl, ArchiveHydrator } from "@/features/filter-archive";
import { RecentlyViewed } from "@/features/recently-viewed";
import { getArtifacts } from "@/shared/api/index.server";
import { MESSAGES } from "@/shared/i18n";
import { Container } from "@/shared/ui";
import { ArchiveGrid } from "./archive-grid";

import { ArchiveHeader } from "./archive-header";
import { ArchiveLayout } from "./archive-layout";

// "./archive-page"에서 다시 내보내면 데모 빌드가 이 파일 자신을 고르므로 여기에 둡니다(archive-page.tsx와 같은 값).
const alternates = { languages: { ko: "/artifacts", en: "/en/artifacts" } };
export const metadata: Metadata = { title: MESSAGES.ko.meta.archiveTitle, description: MESSAGES.ko.meta.archiveDescription, alternates };
export const metadataEn: Metadata = { title: MESSAGES.en.meta.archiveTitle, description: MESSAGES.en.meta.archiveDescription, alternates };

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1)의 아카이브. 빌드 때 기본 조건(추천순 첫 묶음)을 그리고,
 * 주소의 검색 조건은 브라우저가 적용합니다(ArchiveFiltersFromUrl, 검색은 저장해 둔 사본에서).
 */
async function Results({ locale }: { locale: Locale }) {
  const parsed = parseArtifactQuery({});
  const query: ArtifactQuery = locale === "ko" ? parsed : { ...parsed, locale };
  const { items, total } = await getArtifacts({ ...query, limit: ARCHIVE_PAGE_SIZE });
  return (
    <>
      <ArchiveHydrator query={query} items={items} total={total} />
      <ArchiveFiltersFromUrl />
      <ArchiveGrid />
    </>
  );
}

/** 아카이브 화면(정적 데모). 서버 모드와 달리 searchParams를 받지 않습니다(빌드 때는 주소의 쿼리를 알 수 없습니다). */
export function ArchivePage({ locale = "ko" }: { locale?: Locale }) {
  return (
    <main id="main" tabIndex={-1}>
      <Container>
        <ArchiveHeader />
        <ArchiveLayout>
          <Suspense fallback={<p>{MESSAGES[locale].archive.loading}</p>}>
            <Results locale={locale} />
          </Suspense>
          {/* 최근 본 유물(브라우저에만 저장). 결과 아래에 두어 나중에 나타나도 위쪽 내용을 밀지 않습니다. */}
          <RecentlyViewed />
        </ArchiveLayout>
      </Container>
    </main>
  );
}

/** 영어판 */
export const ArchivePageEn = () => <ArchivePage locale="en" />;
