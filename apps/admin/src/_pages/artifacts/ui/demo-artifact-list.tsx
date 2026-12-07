"use client";

import { type ArtifactSummary, artifactStatusSchema, galleryIdSchema } from "@rizer/domain";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { PageHeading, ReadOnlyBanner } from "@/widgets/app-shell";
import { ArtifactFilters, ArtifactPagination, ArtifactTable } from "@/widgets/artifact-table";

/** 한 쪽에 보이는 유물 수(서버 모드와 같다) */
const PAGE_SIZE = 30;

const contains = (value: string, q: string) => value.toLocaleLowerCase().includes(q);

/** 서버 모드의 검색 순서: 이름·원어가 맞은 유물, 소유자·요약이 맞은 유물, 해설·주석만 맞은 유물 */
function relevance(item: ArtifactSummary, q: string): number {
  if (contains(item.title, q) || contains(item.titleOriginal, q)) return 0;
  if (contains(item.owner, q) || contains(item.summary, q)) return 1;
  return 2;
}

/** 해설·주석 검색용 글(주소별, 소문자). 검색할 때만 시드를 따로 받는다(첫 화면 번들에 넣지 않음). */
function useStoryIndex(enabled: boolean): Map<string, string> | undefined {
  const [index, setIndex] = useState<Map<string, string>>();
  useEffect(() => {
    if (!enabled || index) return;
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

function ArtifactList({ items, params }: { items: ArtifactSummary[]; params: URLSearchParams }) {
  const q = params.get("q")?.trim() || undefined;
  const gallery = galleryIdSchema.safeParse(params.get("gallery")).data;
  const status = artifactStatusSchema.safeParse(params.get("status")).data;
  const requested = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const stories = useStoryIndex(Boolean(q));

  const needle = q?.toLocaleLowerCase();
  const matched = items
    .filter((a) => (!gallery || a.gallery === gallery) && (!status || a.status === status))
    .filter((a) => !needle || relevance(a, needle) < 2 || Boolean(stories?.get(a.slug)?.includes(needle)))
    .map((item, order) => ({ item, order }))
    .toSorted((a, b) => (needle ? relevance(a.item, needle) - relevance(b.item, needle) : 0) || a.order - b.order)
    .map(({ item }) => item);
  const total = matched.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 없는 쪽(?page=99)이면 마지막 쪽을 보여 준다.
  const page = Math.min(requested, pageCount);
  return (
    <>
      <PageHeading eyebrow="Collection" title="유물" description={`전설 속 유물 ${total}점`} />
      <ReadOnlyBanner />
      <ArtifactFilters key={params.toString()} q={q} gallery={gallery} status={status} />
      <p className="sr-only" role="status">
        검색 결과 {total}점{pageCount > 1 && `, ${pageCount}쪽 중 ${page}쪽`}
      </p>
      <ArtifactTable items={matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)} />
      <ArtifactPagination page={page} pageCount={pageCount} params={{ q, gallery, status }} />
    </>
  );
}

function ArtifactListFromUrl({ items }: { items: ArtifactSummary[] }) {
  const params = useSearchParams();
  return <ArtifactList items={items} params={new URLSearchParams(params.toString())} />;
}

/** 빌드한 HTML은 첫 쪽(조건 없음)을 담고, 브라우저가 주소 쿼리로 다시 고른다. */
export function DemoArtifactList({ items }: { items: ArtifactSummary[] }) {
  return (
    <Suspense fallback={<ArtifactList items={items} params={new URLSearchParams()} />}>
      <ArtifactListFromUrl items={items} />
    </Suspense>
  );
}
