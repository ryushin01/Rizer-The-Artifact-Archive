// 공유 이미지를 실제로 그리는 코드입니다. 메신저나 SNS에 유물 주소를 붙이면 보이는 그림입니다.

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { galleryName, kindName, type Locale } from "@rizer/domain";
import ky from "ky";
import { ImageResponse } from "next/og";
import sharp from "sharp";

import type { ArtifactDetail } from "@/shared/api/index.server";
import { siteUrl } from "@/shared/config";
import { MESSAGES } from "@/shared/i18n";

/**
 * 유물마다 공유용 이미지(1200×630). 왼쪽에 소장품 사진, 오른쪽에 이름과 권능을 놓습니다.
 * 한글은 Pretendard Bold(OFL)로 그립니다. 글꼴에 없는 문자(데바나가리, 한자 등)가 든 원어 이름은 뺍니다.
 * 그린 PNG의 보관은 og-route.ts가 맡습니다.
 * alt·size·contentType은 Next.js가 읽는 약속된 이름입니다.
 */
export const alt = MESSAGES.ko.meta.ogAlt;
export const altEn = MESSAGES.en.meta.ogAlt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// pnpm의 node_modules 링크는 서버리스 함수에 남지 않으므로 글꼴을 앱 안(assets/fonts, OFL)에 두고 읽습니다.
const FONT = join(process.cwd(), "assets/fonts/Pretendard-Bold.otf");
/** 이름이 길수록 글자를 줄여 두 줄 안에 넣습니다. */
const titleSize = (title: string) => (title.length > 16 ? 56 : title.length > 10 ? 60 : title.length > 7 ? 76 : 96);
// 라틴 문자와 한글(과 공백·가운뎃점·아포스트로피)로만 된 글인지. 글꼴에 없는 문자가 섞이면 네모로 그려지기 때문에 확인합니다.
const latinOrHangul = /^[\u0000-ɏḀ-ỿ가-힣\s·'’]+$/;

/**
 * 미리보기 사진을 직접 받아 JPEG data URI로 넘깁니다. ImageResponse는 내부 주소를 막고 WebP를 그리지 못합니다.
 * 받지 못하면 사진 없이 그립니다.
 */
export async function photoOf(url: string | undefined): Promise<{ src: string; background: string } | null> {
  if (!url) return null;
  try {
    // 저장해 둔 사본의 사진은 이 사이트 기준 경로(/tiles/…)라 사이트 주소를 붙입니다.
    // 본문까지 합쳐 5초(signal). 다시 시도하지 않고, 2xx가 아니면 ky가 던져 아래 catch에서 사진 없이 그립니다.
    const body = await ky.get(new URL(url, siteUrl()), { signal: AbortSignal.timeout(5000), timeout: false, retry: 0 }).arrayBuffer();
    const input = Buffer.from(body);
    // 왼쪽 칸을 사진의 바탕색(왼쪽 위 모서리 1픽셀)으로 칠해 사진과 이어 보이게 합니다.
    const { data } = await sharp(input)
      .extract({ left: 0, top: 0, width: 1, height: 1 })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    // 공유 이미지에 맞게 줄이고 JPEG로 바꿉니다.
    const jpeg = await sharp(input).resize({ width: 880, height: 1180, fit: "inside" }).jpeg({ quality: 82 }).toBuffer();
    return { src: `data:image/jpeg;base64,${jpeg.toString("base64")}`, background: `rgb(${data[0]}, ${data[1]}, ${data[2]})` };
  } catch {
    return null;
  }
}

/** 공유 이미지를 그립니다. 캐시는 부르는 쪽(og-route.ts)이 정합니다. */
export async function render(detail: ArtifactDetail | null | "offline", locale: Locale) {
  const t = MESSAGES[locale].meta;
  const font = await readFile(FONT);
  // 유물을 읽지 못했으면 null로 두고, 아래에서 기본 문구로 그립니다.
  const artifact = detail && detail !== "offline" ? detail.artifact : null;
  const photoUrl = artifact?.image?.previewUrl;
  const photo = await photoOf(photoUrl);
  // 원어 이름: 이름과 다르고, 글꼴로 그릴 수 있는 글자일 때만 보입니다.
  const original =
    artifact && artifact.titleOriginal !== artifact.title && latinOrHangul.test(artifact.titleOriginal) ? artifact.titleOriginal : "";

  // ImageResponse는 JSX를 PNG로 그려 줍니다. 쓸 수 있는 CSS가 제한적이라(flex 위주) 모든 상자에 display: flex를 적습니다.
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
  // photoMissing: 사진 주소는 있는데 받지 못했는지(그러면 부르는 쪽이 짧게만 캐시합니다)
  return { response, photoMissing: Boolean(photoUrl) && !photo };
}
