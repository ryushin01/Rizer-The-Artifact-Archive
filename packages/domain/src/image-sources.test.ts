import { describe, expect, it } from "vitest";

import { imageSources, recoverBrokenImage, showNextImage } from "./index";

const image = { thumbUrl: "/t/thumb.webp", previewUrl: "/t/preview.webp", lqip: "data:image/webp;base64,AA" };

describe("이미지 대체 주소", () => {
  it("카드는 썸네일 → 미리보기 → lqip 순서로 바꿔 그린다", () => {
    expect(imageSources(image, "thumb")).toEqual(["/t/thumb.webp", "/t/preview.webp", "data:image/webp;base64,AA"]);
  });

  it("썸네일이 없던 이미지는 미리보기부터 쓴다", () => {
    expect(imageSources({ ...image, thumbUrl: undefined }, "thumb")).toEqual(["/t/preview.webp", "data:image/webp;base64,AA"]);
  });

  it("큰 사진은 미리보기 → lqip이고, 마지막은 늘 외부 연결이 필요 없는 데이터 URI다", () => {
    const list = imageSources(image, "preview");
    expect(list).toEqual(["/t/preview.webp", "data:image/webp;base64,AA"]);
    expect(list.at(-1)).toMatch(/^data:image\//);
  });

  it("같은 주소는 한 번만 넣는다", () => {
    expect(imageSources({ thumbUrl: "/same.webp", previewUrl: "/same.webp", lqip: "data:image/png;base64,AA" }, "thumb")).toEqual([
      "/same.webp",
      "data:image/png;base64,AA",
    ]);
  });

  it("받지 못할 때마다 다음 주소로 바꾸고, 데이터 URI까지 내려가면 멈춘다", () => {
    const img = { src: "/t/thumb.webp", dataset: {} };
    const sources = imageSources(image, "thumb");
    expect(showNextImage(img, sources)).toBe(true);
    expect(img.src).toBe("/t/preview.webp");
    expect(showNextImage(img, sources)).toBe(true);
    expect(img.src).toBe("data:image/webp;base64,AA");
    expect(showNextImage(img, sources)).toBe(false);
    expect(img.src).toBe("data:image/webp;base64,AA");
  });

  it("화면을 잇기 전에 이미 실패한 사진만 바꾸고, 받는 중이거나 받은 사진은 그대로 둔다", () => {
    const sources = imageSources(image, "preview");
    const failed = { src: "/t/preview.webp", dataset: {}, complete: true, naturalWidth: 0 };
    expect(recoverBrokenImage(failed, sources)).toBe(true);
    expect(failed.src).toBe("data:image/webp;base64,AA");
    const loading = { src: "/t/preview.webp", dataset: {}, complete: false, naturalWidth: 0 };
    expect(recoverBrokenImage(loading, sources)).toBe(false);
    const loaded = { src: "/t/preview.webp", dataset: {}, complete: true, naturalWidth: 1600 };
    expect(recoverBrokenImage(loaded, sources)).toBe(false);
    expect(loaded.src).toBe("/t/preview.webp");
  });
});
