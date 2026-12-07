// 정적 데모의 유물 목록입니다. 서버가 없어 검색·거르기·쪽 나누기를 브라우저에서 합니다.

"use client";

import { type ArtifactSummary, artifactStatusSchema, galleryIdSchema } from "@rizer/domain";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { PageHeading, ReadOnlyBanner } from "@/widgets/app-shell";
import { ArtifactFilters, ArtifactPagination, ArtifactTable } from "@/widgets/artifact-table";

/** 한 쪽에 보이는 유물 수(서버 모드와 같습니다) */
const PAGE_SIZE = 30;

// 대소문자를 가리지 않는 포함 검사
const contains = (value: string, q: string) => value.toLocaleLowerCase().includes(q);

/** 서버 모드의 검색 순서: 이름·원어가 맞은 유물, 소유자·요약이 맞은 유물, 해설·주석만 맞은 유물 */
function relevance(item: ArtifactSummary, q: string): number {
  if (contains(item.title, q) || contains(item.titleOriginal, q)) return 0;
  if (contains(item.owner, q) || contains(item.summary, q)) return 1;
  return 2;
}

/** 해설·주석 검색용 글(주소별, 소문자). 검색할 때만 시드를 따로 받습니다(첫 화면 번들에 넣지 않음). */
function useStoryIndex(enabled: boolean): Map<string, string> | undefined {
  const [index, setIndex] = useState<Map<string, string>>();
  useEffect(() => {
    if (!enabled || index) return;
    // 받는 사이에 컴포넌트가 떼어졌으면 결과를 버립니다(떼어진 뒤 상태를 바꾸지 않게).
    let active = true;
    void import("@rizer/domain/seed").then(({ SEED_ARTIFACTS, SEED_ANNOTATIONS }) => {
      if (!active) return;
      const notes = (slug: string) => (SEED_ANNOTATIONS[slug] ?? []).flatMap((a) => [a.title, a.body]);
      setIndex(new Map(SEED_ARTIFACTS.map((a) => [a.slug, [a.story, ...notes(a.slug)].join("\n").toLocaleLowerCase()])));
    });
    return () => {
      active = false;
    };
  }, [enabled, index]);
  return index;
}

/** 주소의 조건으로 목록을 거르고 정렬해 한 쪽을 그립니다. */
function ArtifactList({ items, params }: { items: ArtifactSummary[]; params: URLSearchParams }) {
  const q = params.get("q")?.trim() || undefined;
  const gallery = galleryIdSchema.safeParse(params.get("gallery")).data;
  const status = artifactStatusSchema.safeParse(params.get("status")).data;
  const requested = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const stories = useStoryIndex(Boolean(q));

  const needle = q?.toLocaleLowerCase();
  // 전시실·상태로 거르고 → 검색어로 거르고 → 원래 순서 번호를 붙여 → 관련도순(같으면 원래 순서)으로 정렬합니다.
  const matched = items
    .filter((a) => (!gallery || a.gallery === gallery) && (!status || a.status === status))
    .filter((a) => !needle || relevance(a, needle) < 2 || Boolean(stories?.get(a.slug)?.includes(needle)))
    .map((item, order) => ({ item, order }))
    .toSorted((a, b) => (needle ? relevance(a.item, needle) - relevance(b.item, needle) : 0) || a.order - b.order)
    .map(({ item }) => item);
  const total = matched.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 없는 쪽(?page=99)이면 마지막 쪽을 보여 줍니다.
  const page = Math.min(requested, pageCount);
  return (
    <>
      <PageHeading eyebrow="Collection" title="유물" description={`전설 속 유물 ${total}점`} />
      <ReadOnlyBanner />
      {/* 주소가 바뀌면 검색 폼을 새로 만들어 칸의 처음 값(defaultValue)을 맞춥니다. */}
      <ArtifactFilters key={params.toString()} q={q} gallery={gallery} status={status} />
      <p className="sr-only" role="status">
        검색 결과 {total}점{pageCount > 1 && `, ${pageCount}쪽 중 ${page}쪽`}
      </p>
      <ArtifactTable items={matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)} />
      <ArtifactPagination page={page} pageCount={pageCount} params={{ q, gallery, status }} />
    </>
  );
}

// 지금 주소의 쿼리를 읽어 목록을 그립니다. useSearchParams는 Suspense 안에서 써야 합니다.
function ArtifactListFromUrl({ items }: { items: ArtifactSummary[] }) {
  const params = useSearchParams();
  return <ArtifactList items={items} params={new URLSearchParams(params.toString())} />;
}

/** 빌드한 HTML은 첫 쪽(조건 없음)을 담고, 브라우저가 주소 쿼리로 다시 고릅니다. */
export function DemoArtifactList({ items }: { items: ArtifactSummary[] }) {
  return (
    <Suspense fallback={<ArtifactList items={items} params={new URLSearchParams()} />}>
      <ArtifactListFromUrl items={items} />
    </Suspense>
  );
}
