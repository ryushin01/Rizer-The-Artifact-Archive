import type { DeepZoomImage } from "./artifact";

/**
 * 이미지 저장소(타일 서버·R2·Blob)에 닿지 못할 때 차례로 바꿔 그릴 주소.
 * 마지막은 늘 데이터 URI(lqip)라 외부 연결 없이도 그려진다. 화면이 비거나 깨진 이미지 표시가 남지 않게 한다.
 * - thumb: 유물 카드·목록(썸네일 → 미리보기 → lqip)
 * - preview: 첫 화면의 큰 사진, 딥줌 타일을 받지 못한 뷰어(미리보기 → lqip)
 */
export function imageSources(
  image: Pick<DeepZoomImage, "thumbUrl" | "previewUrl" | "lqip">,
  from: "thumb" | "preview",
): string[] {
  const list = from === "thumb" && image.thumbUrl ? [image.thumbUrl, image.previewUrl, image.lqip] : [image.previewUrl, image.lqip];
  return [...new Set(list)];
}

/** 바꿔 그릴 <img>. 브라우저의 HTMLImageElement가 그대로 들어간다(이 패키지는 DOM 타입 없이 쓴다). */
type FallbackImage = { src: string; dataset: Record<string, string | undefined> };

/**
 * <img>의 onError에서 부른다. 받지 못한 주소 다음의 대체 주소(imageSources)로 바꿔 그린다.
 * 몇 번째 주소인지는 data-fallback에 적어 같은 주소를 다시 받지 않는다. 바꿨으면 true, 더 없으면 false.
 */
export function showNextImage(img: FallbackImage, sources: readonly string[]): boolean {
  const next = Number(img.dataset.fallback ?? 0) + 1;
  const src = sources[next];
  if (src === undefined) return false;
  img.dataset.fallback = String(next);
  img.src = src;
  return true;
}

/**
 * 하이드레이션 전에 이미 받지 못한 사진도 대체 주소로 바꾼다. 서버에서 그린 <img>는 React가 onError를 달기 전에
 * 실패할 수 있어(이미지 저장소가 끊겨 바로 실패) ref 콜백에서 한 번 확인한다. 아직 받는 중이거나 받은 사진은 그대로 둔다.
 */
export function recoverBrokenImage(
  img: FallbackImage & { complete: boolean; naturalWidth: number },
  sources: readonly string[],
): boolean {
  return img.complete && img.naturalWidth === 0 && img.src !== "" && showNextImage(img, sources);
}
