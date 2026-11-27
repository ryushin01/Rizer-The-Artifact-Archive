"use client";

/* eslint-disable @next/next/no-img-element -- 타일 서버의 미리보기라 next/image 최적화를 거치지 않는다 */
import { recoverBrokenImage, showNextImage } from "@rizer/domain";
import { ImageOff } from "lucide-react";

/**
 * 목록용 정사각 미리보기. 이미지가 없으면 자리 표시를 그린다.
 * sources는 @rizer/domain의 imageSources(썸네일 → 미리보기 → LQIP)라, 타일을 내보내는 공개 사이트에 닿지 못해도 깨진 이미지가 남지 않는다.
 */
export function ArtifactThumb({ sources, alt, color }: { sources?: readonly string[]; alt: string; color?: string }) {
  const src = sources?.[0];
  if (!src) {
    return (
      <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <ImageOff className="size-4" aria-hidden />
        <span className="sr-only">이미지 없음</span>
      </div>
    );
  }
  return (
    <img
      key={sources.join("|")}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      // 서버에서 그린 사진이 화면을 잇기 전에 이미 실패했으면 onError가 불리지 않으므로 처음 붙을 때 한 번 확인한다.
      ref={(img) => {
        if (img) recoverBrokenImage(img, sources);
      }}
      onError={(event) => showNextImage(event.currentTarget, sources)}
      className="size-12 shrink-0 rounded-md object-cover"
      style={{ backgroundColor: color }}
    />
  );
}
