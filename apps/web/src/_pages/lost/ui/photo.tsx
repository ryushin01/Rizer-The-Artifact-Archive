// 연재에 쓰는 유물 사진입니다. 작은 사본이 깨졌으면 다음 주소로 바꿔 받습니다.

"use client";

import { type DeepZoomImage, imageSources, recoverBrokenImage, showNextImage } from "@rizer/domain";

export function Photo({ image, size, alt, eager }: { image: DeepZoomImage; size: "thumb" | "preview"; alt: string; eager?: boolean }) {
  const sources = imageSources(image, size);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 타일 서버의 미리보기라 next/image 최적화를 거치지 않는다
    <img
      src={sources[0]}
      ref={(img) => {
        if (img) recoverBrokenImage(img, sources);
      }}
      onError={(event) => showNextImage(event.currentTarget, sources)}
      alt={alt}
      width={image.width}
      height={image.height}
      loading={eager ? "eager" : "lazy"}
      style={{ backgroundColor: image.dominantColor }}
    />
  );
}
