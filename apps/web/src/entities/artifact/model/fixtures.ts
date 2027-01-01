// 스토리와 테스트에서 쓰는 가상 유물입니다(실제 데이터와 네트워크 없이 화면을 그리려고).

import type { Artifact, ArtifactSummary } from "@rizer/domain";

/** 색만 다른 간단한 그림을 data URL로 만듭니다. 이미지는 네트워크 없이 그리는 SVG입니다. */
const svg = (hue: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><rect width="800" height="1000" fill="hsl(${hue},25%,82%)"/><rect x="370" y="120" width="60" height="760" rx="10" fill="hsl(${hue},20%,30%)"/><rect x="250" y="300" width="300" height="40" rx="8" fill="hsl(${hue},30%,40%)"/></svg>`,
  )}`;

/** i번째 가상 유물. patch로 일부 값만 바꿀 수 있습니다(`...patch`가 마지막이라 앞의 값을 덮어씁니다). */
export function makeArtifactFixture(i: number, patch: Partial<ArtifactSummary> = {}): ArtifactSummary {
  return {
    id: `art_fixture_${i}`,
    slug: `fixture-${i}`,
    // `i % 4`는 4로 나눈 나머지라 0~3을 되풀이합니다. 끝의 `!`는 "값이 꼭 있다"고 TypeScript에 알리는 표시입니다(배열 길이가 4라 안전).
    title: ["엑스칼리버", "묠니르", "아이기스", "만파식적"][i % 4]!,
    titleOriginal: ["Excalibur", "Mjölnir", "Aegis", "萬波息笛"][i % 4]!,
    gallery: (["arthurian", "norse", "greek", "korean"] as const)[i % 4]!,
    kind: (["weapon", "weapon", "armor", "treasure"] as const)[i % 4]!,
    owner: "가상의 소유자",
    maker: "가상의 대장장이",
    power: "스토리에서 보여 주기 위한 가상의 권능입니다.",
    firstRecord: "가상의 문헌",
    recordYear: [1136, 1220, -750, 1281][i % 4]!,
    summary: "가상의 요약입니다.",
    imageAlt: "회색 바탕에 세로로 선 막대 모양의 도형",
    status: "published",
    featured: i === 0,
    image: {
      dziUrl: "https://example.com/image.dzi",
      previewUrl: svg(i * 70),
      width: 800,
      height: 1000,
      lqip: svg(i * 70),
      dominantColor: "#cfcac2",
    },
    annotationCount: 3,
    updatedAt: "2026-11-07T00:00:00.000Z",
    ...patch,
  };
}

/** 자주 쓰는 네 점 */
export const ARTIFACT_FIXTURES = [0, 1, 2, 3].map((i) => makeArtifactFixture(i));

/** 상세 화면에 쓰는 가상 유물(해설과 소장품 정보까지 있는 것) */
export const makeArtifactDetailFixture = (patch: Partial<Artifact> = {}): Artifact => ({
  ...makeArtifactFixture(0),
  story: "가상의 해설입니다.",
  source: {
    institution: "가상 박물관",
    objectId: "1",
    objectTitle: "가상의 소장품",
    objectDate: "500–550",
    objectCulture: "",
    url: "https://example.com",
    imageUrl: "https://example.com/image.jpg",
    license: "CC0-1.0",
    creditLine: "",
    accessionNumber: "1",
    parts: [],
  },
  ...patch,
});
