// artifacts-page.tsx의 정적 데모용 짝입니다.

import type { Metadata } from "next";

import { listForAdmin } from "@/server/artifacts/queries";

import { DemoArtifactList } from "./demo-artifact-list";

// "./artifacts-page"에서 다시 내보내면 데모 빌드가 이 파일 자신을 고르므로 여기에 둡니다.
export const metadata: Metadata = { title: "유물" };

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1)의 유물 목록. 빌드 때 시드 유물을 모두 읽어 넘기고,
 * 검색·전시실·상태·쪽은 브라우저가 주소 쿼리로 고릅니다(서버 모드의 목록과 같은 규칙, demo-artifact-list.tsx).
 */
export async function ArtifactsPage() {
  const { items } = await listForAdmin({ sort: "featured" });
  return <DemoArtifactList items={items} />;
}
