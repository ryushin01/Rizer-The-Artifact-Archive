import { CACHE_TAGS, type Locale } from "@rizer/domain";
import { cacheLife, cacheTag } from "next/cache";

import { getArtifact } from "@/shared/api/index.server";

import { contentType, render } from "./opengraph-image";

type Params = { params: Promise<{ slug: string }> };

/**
 * 공유 이미지 PNG. 유물의 캐시 태그로 보관한다(`'use cache'`). 공유될 때마다 사진을 받아 다시 그리지 않고,
 * 관리 화면에서 저장하면 태그가 비워져 다음 요청에서 새로 그린다.
 * 아카이브에 닿지 못해 기본 그림을 그렸거나, 사진이 있는 유물인데 사진을 받지 못해(저장소 503·시간 초과)
 * 사진 없이 그렸으면 몇 초만 보관해 다음 요청에서 다시 그린다. 사진이 없는 유물은 그대로 오래 보관한다.
 * 정적 데모는 og-route.demo.ts(빌드 때 한 번 그림)를 쓴다.
 */
async function ogPng(slug: string, locale: Locale): Promise<Uint8Array> {
  "use cache";
  cacheTag(CACHE_TAGS.artifacts, CACHE_TAGS.artifact(slug));
  const detail = await getArtifact(slug, locale);
  const { response, photoMissing } = await render(detail, locale);
  if (detail === "offline" || detail?.offline || photoMissing) cacheLife("seconds");
  else cacheLife("days");
  return new Uint8Array(await response.arrayBuffer());
}

async function image({ params }: Params, locale: Locale) {
  const { slug } = await params;
  return new Response(Buffer.from(await ogPng(slug, locale)), { headers: { "content-type": contentType } });
}

export const ArtifactOgImage = (props: Params) => image(props, "ko");
export const ArtifactOgImageEn = (props: Params) => image(props, "en");
