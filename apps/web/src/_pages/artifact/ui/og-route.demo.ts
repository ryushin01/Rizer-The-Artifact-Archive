// og-route.ts의 정적 데모용 짝입니다.

import type { Locale } from "@rizer/domain";

import { getArtifact } from "@/shared/api/index.server";

import { contentType, render } from "./opengraph-image";

type Params = { params: Promise<{ slug: string }> };

/** 정적 데모(NEXT_PUBLIC_DEMO=1)의 공유 이미지. 빌드 때 유물마다 한 번 그려 파일로 내보냅니다(캐시 태그가 없습니다). */
async function image({ params }: Params, locale: Locale) {
  const { slug } = await params;
  const { response } = await render(await getArtifact(slug, locale), locale);
  return new Response(await response.arrayBuffer(), { headers: { "content-type": contentType } });
}

export const ArtifactOgImage = (props: Params) => image(props, "ko");
export const ArtifactOgImageEn = (props: Params) => image(props, "en");
