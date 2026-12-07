// DB의 줄(row)을 공개 API가 내보내는 모양으로 바꾸는 함수들입니다.

import type { Annotation, Artifact, ArtifactSummary, DeepZoomImage } from "@rizer/domain";
import type { Storage } from "@rizer/storage";

import type { StoredImage } from "@/entities/artifact";

import type { AnnotationRow, ArtifactWithCount } from "./repository";

/**
 * 카드용 썸네일 키. 저장된 키가 없어도 공개 사이트의 정적 시드 타일(tiles/…)에는 미리보기 옆에 썸네일이 있으므로
 * 그 경로를 씁니다(큐레이터가 고쳐서 시드 동기화가 건드리지 않는 시드 유물도 썸네일을 받습니다).
 * 정적 시드 타일의 썸네일은 내보내기 스크립트(export:seed-tiles)가 없으면 만들어 두고, 테스트(seed.test.ts)가 확인합니다.
 * 그래도 썸네일을 받지 못하면 카드가 미리보기로 바꿔 그립니다(ArtifactCard의 onError).
 */
function thumbKeyOf(image: StoredImage): string | undefined {
  if (image.thumbKey) return image.thumbKey;
  if (image.previewKey.startsWith("tiles/") && image.previewKey.endsWith("/preview.webp")) {
    return image.previewKey.replace(/preview\.webp$/, "thumb.webp");
  }
  return undefined;
}

/** 저장된 이미지(스토리지 키)를 공개 주소가 담긴 딥줌 이미지로 바꿉니다. `Pick<Storage, "publicUrl">`: 스토리지의 기능 가운데 publicUrl만 있으면 됩니다. */
function toDeepZoomImage(image: StoredImage | null, storage: Pick<Storage, "publicUrl">): DeepZoomImage | null {
  if (!image) return null;
  const thumbKey = thumbKeyOf(image);
  return {
    dziUrl: storage.publicUrl(image.dziKey),
    previewUrl: storage.publicUrl(image.previewKey),
    ...(thumbKey && { thumbUrl: storage.publicUrl(thumbKey) }),
    width: image.width,
    height: image.height,
    lqip: image.lqip,
    dominantColor: image.dominantColor,
  };
}

/** DB의 유물 줄 → 공개 API의 유물. 내보낼 필드를 하나씩 적어, DB에만 있는 값(버전 등)이 실수로 나가지 않게 합니다. */
export function toArtifact(row: ArtifactWithCount, storage: Pick<Storage, "publicUrl">): Artifact {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    titleOriginal: row.titleOriginal,
    gallery: row.gallery,
    kind: row.kind,
    owner: row.owner,
    maker: row.maker,
    power: row.power,
    firstRecord: row.firstRecord,
    recordYear: row.recordYear,
    summary: row.summary,
    story: row.story,
    imageAlt: row.imageAlt,
    status: row.status,
    featured: row.featured,
    source: row.source,
    image: toDeepZoomImage(row.image, storage),
    annotationCount: Number(row.annotationCount),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** 목록용 요약: 해설 본문과 출처를 뺍니다. 밑줄로 시작하는 이름은 "꺼내기만 하고 쓰지 않는다"는 표시입니다. */
export function toArtifactSummary(row: ArtifactWithCount, storage: Pick<Storage, "publicUrl">): ArtifactSummary {
  const { story: _story, source: _source, ...rest } = toArtifact(row, storage);
  return rest;
}

/** DB의 주석 줄 → 공개 API의 주석. 네 열(x·y·w·h)을 region 하나로 묶습니다. */
export function toAnnotation(row: AnnotationRow): Annotation {
  return {
    id: row.id,
    artifactId: row.artifactId,
    title: row.title,
    body: row.body,
    order: row.order,
    region: { x: row.x, y: row.y, w: row.w, h: row.h },
  };
}
