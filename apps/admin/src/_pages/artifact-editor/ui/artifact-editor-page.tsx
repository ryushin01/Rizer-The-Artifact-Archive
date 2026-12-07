// 새 유물·유물 편집 화면의 서버 컴포넌트입니다.

import { ArrowLeft, ExternalLink, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { Button, buttonVariants } from "@rizer/ui/components/button";
import { Skeleton } from "@rizer/ui/components/skeleton";

import { StatusBadge } from "@/entities/artifact";
import { canEdit, OFFLINE_DISABLED_REASON } from "@/entities/user";
import { ArtifactForm } from "./artifact-form";
import { DeleteArtifactButton } from "./delete-artifact-button";
import { PublishToggle } from "./publish-toggle";
import { getDbMode } from "@/db/server";
import { getCurrentUser } from "@/server/auth/current-user";
import { getForAdmin, listForAdmin } from "@/server/artifacts/queries";
import { isStaticDemo, webUrl } from "@/shared/config";
import { PageHeading, ReadOnlyBanner } from "@/widgets/app-shell";

import { CreatedNotice } from "./created-notice";
import { ImageCard } from "./image-card";

// 두 화면이 함께 쓰는 "불러오는 중" 뼈대와 "유물 목록" 링크
const fallback = <Skeleton className="h-[70vh]" aria-label="불러오는 중" />;
const backLink = (
  <Link href="/artifacts" className={buttonVariants({ variant: "ghost", size: "sm", className: "w-fit" })}>
    <ArrowLeft aria-hidden />
    유물 목록
  </Link>
);

// 새 유물 화면의 제목
export const newMetadata: Metadata = { title: "새 유물" };

/** 새 유물 화면. 게스트는 만들 수 없어 목록으로 보냅니다. */
async function NewContent() {
  const user = await getCurrentUser();
  if (!canEdit(user)) redirect("/artifacts");
  return (
    <>
      {backLink}
      <PageHeading eyebrow="Curation" title="새 유물" description="기본 정보를 저장한 뒤 이미지를 올리고 주석을 답니다." />
      <ArtifactForm readOnly={false} />
    </>
  );
}

/** 새 유물 화면 */
export function NewArtifactPage() {
  return (
    <Suspense fallback={fallback}>
      <NewContent />
    </Suspense>
  );
}

/** 정적 데모는 시드 유물마다 편집 화면을 빌드 때 그립니다(서버 모드는 요청 때 그립니다). 주석 편집 화면도 같은 목록을 씁니다. */
export const generateArtifactParams = isStaticDemo
  ? async () => (await listForAdmin({ sort: "featured" })).items.map((a) => ({ id: a.id }))
  : undefined;

/** 편집 화면의 제목("엑스칼리버 편집") */
export async function generateEditMetadata({ params }: PageProps<"/artifacts/[id]">): Promise<Metadata> {
  const { id } = await params;
  const found = await getForAdmin(id);
  return { title: found ? `${found.artifact.title} 편집` : "유물 편집" };
}

/** 유물을 읽어 편집 화면을 그립니다. */
async function EditContent({ params }: PageProps<"/artifacts/[id]">) {
  // 주소의 id, 사용자, DB 상태를 동시에 기다립니다.
  const [{ id }, user, mode] = await Promise.all([params, getCurrentUser(), getDbMode()]);
  const found = await getForAdmin(id);
  if (!found) notFound();
  const { artifact } = found;
  const editable = canEdit(user);
  const offline = mode === "demo";
  return (
    <>
      {backLink}
      <PageHeading
        eyebrow="Artifact"
        title={artifact.title}
        description={
          <span className="inline-flex items-center gap-2">
            <StatusBadge status={artifact.status} />
            {artifact.titleOriginal}
          </span>
        }
        actions={
          <>
            {/* 공개 유물: 공개 사이트의 그 화면으로 가는 링크(새 창) */}
            {artifact.status === "published" && (
              <a
                href={`${webUrl()}/artifacts/${artifact.slug}`}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: "ghost" })}
              >
                공개 사이트에서 보기
                <ExternalLink aria-hidden />
                <span className="sr-only">(새 창)</span>
              </a>
            )}
            {/* 정적 데모에는 미리 보기 링크를 만드는 서버가 없습니다. */}
            {/* 비공개 유물을 공개 화면 모양으로 봅니다. 누를 때마다 서명한 링크를 만들어 공개 사이트로 보냅니다. */}
            {artifact.status !== "published" && !isStaticDemo && (
              <a
                href={`/api/artifacts/${artifact.id}/preview`}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: "ghost" })}
              >
                공개 사이트에서 미리 보기
                <ExternalLink aria-hidden />
                <span className="sr-only">(새 창)</span>
              </a>
            )}
            {editable && <PublishToggle id={artifact.id} status={artifact.status} />}
            {editable && <DeleteArtifactButton id={artifact.id} title={artifact.title} />}
            {/* 데모 모드(운영 DB 끊김): 삭제를 끈 채 보여 주고 이유를 단추 아래 문구로 잇습니다(저장 단추도 같은 문구). */}
            {offline && (
              <Button type="button" variant="outline" disabled aria-describedby="offline-disabled-reason">
                <Trash2 aria-hidden />
                삭제
              </Button>
            )}
          </>
        }
      />
      {offline ? (
        <p id="offline-disabled-reason" className="text-sm text-black/70">
          {OFFLINE_DISABLED_REASON}
        </p>
      ) : (
        !editable && <ReadOnlyBanner />
      )}
      {/* CreatedNotice는 주소의 쿼리를 읽으므로 Suspense 안에 둡니다. */}
      <Suspense>
        <CreatedNotice />
      </Suspense>
      <ImageCard artifact={artifact} readOnly={!editable} />
      <ArtifactForm
        artifact={artifact}
        version={found.versions.content}
        readOnly={!editable}
        disabledReason={offline ? OFFLINE_DISABLED_REASON : undefined}
      />
    </>
  );
}

/** 유물 편집 화면 */
export function EditArtifactPage(props: PageProps<"/artifacts/[id]">) {
  return (
    <Suspense fallback={fallback}>
      <EditContent {...props} />
    </Suspense>
  );
}
