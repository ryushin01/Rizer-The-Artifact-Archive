// 주석 편집 화면의 서버 컴포넌트입니다.

import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@rizer/ui/components/button";
import { Skeleton } from "@rizer/ui/components/skeleton";

import { canEdit, OFFLINE_DISABLED_REASON } from "@/entities/user";
import { AnnotationEditor } from "./annotation-editor";
import { getDbMode } from "@/db/server";
import { getCurrentUser } from "@/server/auth/current-user";
import { getForAdmin, listForAdmin } from "@/server/artifacts/queries";
import { isStaticDemo } from "@/shared/config";
import { PageHeading, ReadOnlyBanner } from "@/widgets/app-shell";

/** 정적 데모는 시드 유물마다 주석 화면을 빌드 때 그립니다(서버 모드는 요청 때 그립니다). */
export const generateStaticParams = isStaticDemo
  ? async () => (await listForAdmin({ sort: "featured" })).items.map((a) => ({ id: a.id }))
  : undefined;

/** 화면의 제목("엑스칼리버 주석") */
export async function generateMetadata({ params }: PageProps<"/artifacts/[id]/annotations">): Promise<Metadata> {
  const { id } = await params;
  const found = await getForAdmin(id);
  return { title: found ? `${found.artifact.title} 주석` : "주석 편집" };
}

/** 유물과 주석을 읽어 편집기를 그립니다. */
async function Content({ params }: PageProps<"/artifacts/[id]/annotations">) {
  const [{ id }, user, mode] = await Promise.all([params, getCurrentUser(), getDbMode()]);
  const found = await getForAdmin(id);
  if (!found) notFound();
  const { artifact, annotations } = found;
  return (
    <>
      <Link href={`/artifacts/${id}`} className={buttonVariants({ variant: "ghost", size: "sm", className: "w-fit" })}>
        <ArrowLeft aria-hidden />
        {artifact.title} 정보
      </Link>
      <PageHeading
        eyebrow="Annotations"
        title={`${artifact.title} 주석`}
        description="이미지의 한 부분을 골라 설명을 답니다. 목록 순서가 공개 사이트 안내 투어의 순서입니다."
      />
      {/* 데모 모드(운영 DB 끊김)의 안내는 콘솔 틀이 위쪽에 띄웁니다. */}
      {!canEdit(user) && mode === "live" && <ReadOnlyBanner />}
      {/* 이미지가 있어야 주석을 달 수 있습니다. */}
      {artifact.image ? (
        <AnnotationEditor
          artifactId={artifact.id}
          image={artifact.image}
          imageAlt={artifact.imageAlt}
          initial={annotations}
          version={found.versions.annotations}
          readOnly={!canEdit(user)}
          disabledReason={mode === "demo" ? OFFLINE_DISABLED_REASON : undefined}
        />
      ) : (
        <p className="text-muted-foreground">먼저 원본 이미지를 올려 주세요.</p>
      )}
    </>
  );
}

/** 주석 편집 화면 */
export function AnnotationEditorPage(props: PageProps<"/artifacts/[id]/annotations">) {
  return (
    <Suspense fallback={<Skeleton className="h-[70vh]" aria-label="불러오는 중" />}>
      <Content {...props} />
    </Suspense>
  );
}
