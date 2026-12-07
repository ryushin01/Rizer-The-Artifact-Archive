// 목록에서 쓰는 작은 유물 사진입니다.

"use client";

/* eslint-disable @next/next/no-img-element -- 타일 서버의 미리보기라 next/image 최적화를 거치지 않는다 */
import { recoverBrokenImage, showNextImage } from "@rizer/domain";
import { ImageOff } from "lucide-react";

/**
 * 목록용 정사각 미리보기. 이미지가 없으면 자리 표시를 그립니다.
 * sources는 @rizer/domain의 imageSources(썸네일 → 미리보기 → LQIP)라, 타일을 내보내는 공개 사이트에 닿지 못해도 깨진 이미지가 남지 않습니다.
 */
export function ArtifactThumb({ sources, alt, color }: { sources?: readonly string[]; alt: string; color?: string }) {
  const src = sources?.[0];
  // 사진이 없는 유물: 아이콘과, 화면 낭독기용 글자("이미지 없음")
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
      // 주소 목록이 바뀌면 img를 새로 만들어, 대체 주소로 바꾼 표시도 처음부터 다시 씁니다.
      key={sources.join("|")}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      // 서버에서 그린 사진이 화면을 잇기 전에 이미 실패했으면 onError가 불리지 않으므로 처음 붙을 때 한 번 확인합니다.
      ref={(img) => {
        if (img) recoverBrokenImage(img, sources);
      }}
      onError={(event) => showNextImage(event.currentTarget, sources)}
      // 관리 화면의 스타일은 Tailwind 클래스로 씁니다(size-12 = 가로·세로 48px, object-cover = 칸을 꽉 채우게 자름).
      className="size-12 shrink-0 rounded-md object-cover"
      style={{ backgroundColor: color }}
    />
  );
}
