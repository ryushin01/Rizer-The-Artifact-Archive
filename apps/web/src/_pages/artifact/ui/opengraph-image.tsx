import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { CACHE_TAGS, galleryName, kindName, type Locale } from "@rizer/domain";
import { cacheLife, cacheTag } from "next/cache";
import ky from "ky";
import { ImageResponse } from "next/og";
import sharp from "sharp";

import { getArtifact } from "@/shared/api/index.server";
import { siteUrl } from "@/shared/config";
import { MESSAGES } from "@/shared/i18n";

/**
 * 유물마다 공유용 이미지(1200×630). 왼쪽에 소장품 사진, 오른쪽에 이름과 권능을 놓는다.
 * 한글은 Pretendard Bold(OFL)로 그린다. 글꼴에 없는 문자(데바나가리, 한자 등)가 든 원어 이름은 뺀다.
 * 그린 PNG는 유물의 캐시 태그로 보관한다(`'use cache'`). 공유될 때마다 사진을 받아 다시 그리지 않고,
 * 관리 화면에서 저장하면 태그가 비워져 다음 요청에서 새로 그린다.
 */
export const alt = MESSAGES.ko.meta.ogAlt;
export const altEn = MESSAGES.en.meta.ogAlt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// pnpm의 node_modules 링크는 서버리스 함수에 남지 않으므로 글꼴을 앱 안(assets/fonts, OFL)에 두고 읽는다.
const FONT = join(process.cwd(), "assets/fonts/Pretendard-Bold.otf");
/** 이름이 길수록 글자를 줄여 두 줄 안에 넣는다. */
const titleSize = (title: string) => (title.length > 16 ? 56 : title.length > 10 ? 60 : title.length > 7 ? 76 : 96);
const latinOrHangul = /^[\u0000-ɏḀ-ỿ가-힣\s·'’]+$/;

/**
 * 미리보기 사진을 직접 받아 JPEG data URI로 넘긴다. ImageResponse는 내부 주소를 막고 WebP를 그리지 못한다.
 * 받지 못하면 사진 없이 그린다.
 */
export async function photoOf(url: string | undefined): Promise<{ src: string; background: string } | null> {
  if (!url) return null;
  try {
    // 저장해 둔 사본의 사진은 이 사이트 기준 경로(/tiles/…)라 사이트 주소를 붙인다.
    // 본문까지 합쳐 5초(signal). 다시 시도하지 않고, 2xx가 아니면 ky가 던져 아래 catch에서 사진 없이 그린다.
    const body = await ky.get(new URL(url, siteUrl()), { signal: AbortSignal.timeout(5000), timeout: false, retry: 0 }).arrayBuffer();
    const input = Buffer.from(body);
    // 왼쪽 칸을 사진의 바탕색(왼쪽 위 모서리)으로 칠해 사진과 이어 보이게 한다.
    const { data } = await sharp(input)
      .extract({ left: 0, top: 0, width: 1, height: 1 })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const jpeg = await sharp(input).resize({ width: 880, height: 1180, fit: "inside" }).jpeg({ quality: 82 }).toBuffer();
    return { src: `data:image/jpeg;base64,${jpeg.toString("base64")}`, background: `rgb(${data[0]}, ${data[1]}, ${data[2]})` };
  } catch {
    return null;
  }
}

type Params = { params: Promise<{ slug: string }> };

/**
 * 공유 이미지 PNG. 아카이브에 닿지 못해 기본 그림을 그렸거나, 사진이 있는 유물인데 사진을 받지 못해(저장소 503·시간 초과)
 * 사진 없이 그렸으면 몇 초만 보관해 다음 요청에서 다시 그린다. 사진이 없는 유물은 그대로 오래 보관한다.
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

async function render(detail: Awaited<ReturnType<typeof getArtifact>>, locale: Locale) {
  const t = MESSAGES[locale].meta;
  const font = await readFile(FONT);
  const artifact = detail && detail !== "offline" ? detail.artifact : null;
  const photoUrl = artifact?.image?.previewUrl;
  const photo = await photoOf(photoUrl);
  const original =
    artifact && artifact.titleOriginal !== artifact.title && latinOrHangul.test(artifact.titleOriginal) ? artifact.titleOriginal : "";

  const response = new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#050505", color: "#f4f2ee", fontFamily: "Pretendard" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 480,
          height: "100%",
          background: photo?.background ?? artifact?.image?.dominantColor ?? "#1a1a1a",
        }}
      >
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element -- ImageResponse 안에서는 img만 쓴다
          <img src={photo.src} alt="" style={{ maxWidth: 440, maxHeight: 590, objectFit: "contain" }} />
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: "56px 64px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 22, letterSpacing: 4, color: "#b9b4ab" }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: "#e2283c" }} />
          <div style={{ display: "flex" }}>RIZER · THE ARTIFACT ARCHIVE</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {artifact && (
            <div style={{ display: "flex", fontSize: 26, color: "#e2283c" }}>
              {`${galleryName(artifact.gallery, locale)} · ${kindName(artifact.kind, locale)}`}
            </div>
          )}
          <div style={{ display: "flex", fontSize: titleSize(artifact?.title ?? ""), lineHeight: 1.1, wordBreak: "keep-all" }}>
            {artifact?.title ?? t.ogFallbackTitle}
          </div>
          {original && <div style={{ display: "flex", fontSize: 30, color: "#b9b4ab" }}>{original}</div>}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 28,
            lineHeight: 1.45,
            color: "#e4e0d8",
            maxHeight: 82,
            overflow: "hidden",
            wordBreak: "keep-all",
          }}
        >
          {artifact?.power ?? t.ogFallbackPower}
        </div>
      </div>
    </div>,
    { ...size, fonts: [{ name: "Pretendard", data: font, weight: 700, style: "normal" }] },
  );
  return { response, photoMissing: Boolean(photoUrl) && !photo };
}

async function image({ params }: Params, locale: Locale) {
  const { slug } = await params;
  return new Response(Buffer.from(await ogPng(slug, locale)), { headers: { "content-type": contentType } });
}

export const ArtifactOgImage = (props: Params) => image(props, "ko");
export const ArtifactOgImageEn = (props: Params) => image(props, "en");
