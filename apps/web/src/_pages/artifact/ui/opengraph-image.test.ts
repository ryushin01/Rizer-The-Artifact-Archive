// @vitest-environment node
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";

import { photoOf } from "./opengraph-image";

vi.mock("server-only", () => ({}));

afterEach(() => vi.unstubAllGlobals());

describe("photoOf(공유 이미지의 사진)", () => {
  it("사이트 기준 경로의 사진을 받아 JPEG data URI와 바탕색으로 바꾼다", async () => {
    const png = await sharp({ create: { width: 4, height: 4, channels: 3, background: { r: 10, g: 20, b: 30 } } })
      .png()
      .toBuffer();
    const fetchMock = vi.fn().mockResolvedValue(new Response(new Uint8Array(png)));
    vi.stubGlobal("fetch", fetchMock);
    const photo = await photoOf("/tiles/excalibur/preview.webp");
    expect(photo?.src).toMatch(/^data:image\/jpeg;base64,/);
    expect(photo?.background).toBe("rgb(10, 20, 30)");
    const [request] = fetchMock.mock.calls[0]!;
    expect(new URL(request.url).pathname).toBe("/tiles/excalibur/preview.webp");
  });

  it("사진이 없거나 받지 못하면(실패 응답·연결 실패) 다시 시도하지 않고 사진 없이 그린다", async () => {
    await expect(photoOf(undefined)).resolves.toBeNull();
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(photoOf("/tiles/x.webp")).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(photoOf("/tiles/x.webp")).resolves.toBeNull();
  });
});
