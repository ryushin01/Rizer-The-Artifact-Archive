import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@rizer/ui/components/button";
import { Skeleton } from "@rizer/ui/components/skeleton";

import { canEdit } from "@/entities/user";
import { getCurrentUser } from "@/server/auth/current-user";
import { getStats } from "@/server/artifacts/queries";
import { ArtifactTable } from "@/widgets/artifact-table";
import { GalleryFolders } from "./gallery-folders";
import { StatTiles } from "./stat-tiles";

export const metadata: Metadata = { title: "대시보드" };

async function Content() {
  const [user, { stats, recent }] = await Promise.all([getCurrentUser(), getStats()]);
  return (
    <>
      {/* 바탕 화면 구도: 왼쪽 위젯, 가운데 인사말, 오른쪽 폴더. 좁은 화면에서는 인사말·위젯·폴더 순으로 쌓인다. */}
      <div className="grid items-center gap-10 xl:min-h-[calc(100svh-15rem)] xl:grid-cols-[312px_1fr_192px] xl:items-start">
        <div className="order-2 xl:order-1">
          <h2 className="sr-only">현황</h2>
          <StatTiles stats={stats} />
        </div>
        <div className="order-1 flex flex-col items-center gap-6 pt-4 text-center xl:order-2 xl:self-center xl:pt-0">
          <h1 className="text-4xl break-keep leading-[1.05] font-extrabold tracking-tight text-black md:text-5xl 2xl:text-6xl">
            {user.name}님, 반갑습니다.
            <br />
            <Link
              href="/artifacts"
              className="underline decoration-black/20 decoration-[3px] underline-offset-[6px] transition-colors hover:decoration-black/60"
            >
              전설 유물 {stats.total.toLocaleString("ko-KR")}점
            </Link>
            을 돌봅니다.
          </h1>
          <p className="max-w-xl text-base break-keep leading-relaxed text-black/60 md:text-lg">
            아카이브의 유물과 딥줌 이미지, 주석 현황입니다. 폴더를 열면 전시실별 유물을, 아래 Dock에서 다른 화면을 엽니다.
          </p>
          {canEdit(user) && (
            <Link href="/artifacts/new" className={buttonVariants({ size: "lg" })}>
              <Plus aria-hidden />새 유물
            </Link>
          )}
        </div>
        <div className="order-3">
          <GalleryFolders />
        </div>
      </div>
      <section id="recent" aria-labelledby="recent-title" className="flex scroll-mt-16 flex-col gap-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <p aria-hidden className="text-xs font-semibold tracking-[0.15em] text-black/60 uppercase">
            Recent
          </p>
          <h2 id="recent-title" className="text-2xl font-bold tracking-tight">
            최근 수정한 유물
          </h2>
        </div>
        <ArtifactTable items={recent} />
      </section>
    </>
  );
}

export function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center gap-6 pt-24" aria-busy="true" aria-label="불러오는 중">
          <Skeleton className="h-14 w-96 max-w-full rounded-2xl" />
          <Skeleton className="h-6 w-80 max-w-full rounded-full" />
          <Skeleton className="mt-10 h-80 w-full rounded-2xl" />
        </div>
      }
    >
      <Content />
    </Suspense>
  );
}
