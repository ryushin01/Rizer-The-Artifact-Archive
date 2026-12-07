// 유물 목록 화면의 서버 컴포넌트입니다. 주소 쿼리(검색어·전시실·상태·쪽)로 DB를 읽어 그립니다.

import { artifactStatusSchema, galleryIdSchema } from "@rizer/domain";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@rizer/ui/components/button";
import { Skeleton } from "@rizer/ui/components/skeleton";

import { canEdit } from "@/entities/user";
import { getDbMode } from "@/db/server";
import { getCurrentUser } from "@/server/auth/current-user";
import { listForAdmin } from "@/server/artifacts/queries";
import { PageHeading, ReadOnlyBanner } from "@/widgets/app-shell";
import { ArtifactFilters, ArtifactPagination, ArtifactTable } from "@/widgets/artifact-table";

import { BulkStatusForm } from "./bulk-status-form";

/** 일괄 공개 폼의 id(표의 체크박스가 form 속성으로 가리킴) */
const BULK_FORM_ID = "bulk-status";

export const metadata: Metadata = { title: "유물" };

// 같은 이름의 쿼리가 여러 번 오면 배열로 들어옵니다. 첫 값만 씁니다.
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** 한 쪽에 보이는 유물 수 */
const PAGE_SIZE = 30;

/** 조건에 맞는 한 쪽을 읽어 그립니다. */
async function Content({ searchParams }: { searchParams: PageProps<"/artifacts">["searchParams"] }) {
  const params = await searchParams;
  const q = one(params.q)?.trim() || undefined;
  // 주소의 값은 아무 글자나 올 수 있어 스키마로 확인합니다. 모르는 값이면 undefined(조건 없음)
  const gallery = galleryIdSchema.safeParse(one(params.gallery)).data;
  const status = artifactStatusSchema.safeParse(one(params.status)).data;
  // 쪽 번호: 숫자가 아니거나 1보다 작으면 1
  const requested = Math.max(1, Number.parseInt(one(params.page) ?? "1", 10) || 1);
  const query = { q, gallery, status, sort: "featured" as const, limit: PAGE_SIZE };
  // 사용자, DB 상태, 목록을 동시에 읽습니다.
  const [user, mode, first] = await Promise.all([
    getCurrentUser(),
    getDbMode(),
    listForAdmin({ ...query, offset: (requested - 1) * PAGE_SIZE }),
  ]);
  const pageCount = Math.max(1, Math.ceil(first.total / PAGE_SIZE));
  const page = Math.min(requested, pageCount);
  // 없는 쪽(?page=99, 지운 뒤 줄어든 목록)이면 마지막 쪽을 다시 읽습니다.
  const { items, total } = page === requested ? first : await listForAdmin({ ...query, offset: (page - 1) * PAGE_SIZE });
  return (
    <>
      <PageHeading
        eyebrow="Collection"
        title="유물"
        description={`전설 속 유물 ${total}점`}
        actions={
          canEdit(user) && (
            <Link href="/artifacts/new" className={buttonVariants()}>
              <Plus aria-hidden />새 유물
            </Link>
          )
        }
      />
      {/* 데모 모드(운영 DB 끊김)의 안내는 콘솔 틀이 위쪽에 띄웁니다. 여기서는 게스트 안내만 띄웁니다. */}
      {!canEdit(user) && mode === "live" && <ReadOnlyBanner />}
      <ArtifactFilters q={q} gallery={gallery} status={status} />
      {/* 검색 결과 수를 화면 낭독기에 알립니다. */}
      <p className="sr-only" role="status">
        검색 결과 {total}점{pageCount > 1 && `, ${pageCount}쪽 중 ${page}쪽`}
      </p>
      {/* 편집할 수 있는 계정만 표에서 여러 점을 골라 한 번에 공개·비공개로 바꿀 수 있습니다. */}
      {canEdit(user) && items.length > 0 && <BulkStatusForm formId={BULK_FORM_ID} total={items.length} />}
      <ArtifactTable items={items} selectFormId={canEdit(user) && items.length > 0 ? BULK_FORM_ID : undefined} />
      <ArtifactPagination page={page} pageCount={pageCount} params={{ q, gallery, status }} />
    </>
  );
}

/** 유물 목록 화면 */
export function ArtifactsPage({ searchParams }: PageProps<"/artifacts">) {
  return (
    <Suspense fallback={<Skeleton className="h-96" aria-label="불러오는 중" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
