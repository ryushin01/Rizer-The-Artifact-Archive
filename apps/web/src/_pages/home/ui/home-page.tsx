// 첫 화면의 서버 컴포넌트입니다. 유물 목록을 읽어 각 섹션(클라이언트 컴포넌트)에 props로 넘깁니다.

import type { Locale } from "@rizer/domain";
import { Suspense } from "react";

import { getArtifacts } from "@/shared/api/index.server";
import { SnapshotNotice } from "@/shared/ui";
import { Collection } from "./collection";
import { Faq } from "./faq";
import { FinalCta } from "./final-cta";
import { Hero } from "./hero";
import { LegendMap } from "./legend-map";
import { Realms } from "./realms";
import { Statement } from "./statement";
import { Timeline } from "./timeline";
import { toRealmSummaries, toTimelineItem } from "../model";

/** 컬렉션에 먼저 보여 줄 유물 수. 대표 유물이 앞에 오므로 처음 시드한 열여섯 점이 나옵니다. */
const COLLECTION_SIZE = 16;

/**
 * 유물 목록이 필요한 부분. 평소에는 오래 캐시해 정적 화면에 들어가고,
 * 공개 API에 닿지 못하면(빌드 중 어드민이 꺼져 있음 등) 짧게만 캐시하므로 요청 때 채웁니다(Suspense).
 * async 함수 컴포넌트는 서버 컴포넌트에서만 쓸 수 있습니다. 데이터를 기다렸다가 그립니다.
 */
async function Exhibition({ locale }: { locale: Locale }) {
  const { items, offline } = await getArtifacts(locale === "ko" ? {} : { locale });
  // 대표 유물(히어로에 돌아가며 보일 것). 하나도 없으면 아래에서 앞의 다섯 점을 대신 씁니다.
  const featured = items.filter((a) => a.featured);
  // 전시실별 요약은 한 번만 계산해 전시실 목록과 지도에 함께 넘깁니다.
  const realms = toRealmSummaries(items);
  return (
    <>
      {/* 사본으로 보여 주는 중이면 안내를 띄웁니다. */}
      {offline && <SnapshotNotice />}
      <Hero featured={featured.length ? featured : items.slice(0, 5)} />
      <Statement />
      <Collection artifacts={items.slice(0, COLLECTION_SIZE)} total={items.length} />
      <Realms realms={realms} />
      <LegendMap realms={realms} />
      <Timeline artifacts={items.map(toTimelineItem)} />
      <Faq />
      <FinalCta count={items.length} />
    </>
  );
}

/** 첫 화면: 한 장으로 이어지는 전시 소개 */
export function HomePage({ locale = "ko" }: { locale?: Locale }) {
  return (
    // id="main"은 본문 바로가기 링크의 목적지입니다. tabIndex={-1}은 Tab으로는 서지 않지만 코드로 초점을 줄 수 있게 합니다.
    <main id="main" tabIndex={-1}>
      {/* 목록을 기다리는 동안 보일 자리. 화면 높이만큼 비워 두고 aria-busy로 "불러오는 중"임을 알립니다. */}
      <Suspense fallback={<div style={{ minHeight: "100svh" }} aria-busy="true" />}>
        <Exhibition locale={locale} />
      </Suspense>
    </main>
  );
}

/** 영어판 첫 화면 */
export const HomePageEn = () => <HomePage locale="en" />;
