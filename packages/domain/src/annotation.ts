// 주석(사진의 한 부분에 다는 설명)의 모양과, 표준 형식(W3C Web Annotation)으로 주고받는 함수들입니다.

import { z } from "zod";

/**
 * 이미지 주석. W3C Web Annotation Data Model의 부분 집합입니다.
 * 영역은 Media Fragments의 백분율 좌표(xywh=percent:x,y,w,h)로 저장해,
 * 이미지 해상도가 바뀌어도(다시 타일링해도) 위치가 그대로 맞습니다.
 * https://www.w3.org/TR/annotation-model/ · https://www.w3.org/TR/media-frags/
 *
 * refine은 여러 값을 함께 보는 검사입니다: 왼쪽 + 너비, 위 + 높이가 100을 넘지 않아야 합니다(소수점 오차만큼의 여유를 둡니다).
 */
export const regionSchema = z
  .object({
    x: z.number().min(0).max(100),
    y: z.number().min(0).max(100),
    w: z.number().gt(0).max(100),
    h: z.number().gt(0).max(100),
  })
  .refine((r) => r.x + r.w <= 100.0001 && r.y + r.h <= 100.0001, "영역이 이미지 밖으로 나갑니다.");
export type Region = z.infer<typeof regionSchema>;

/** 어드민에서 편집하는 입력값 */
export const annotationInputSchema = z.object({
  title: z.string().trim().min(1, "제목을 입력하세요.").max(80),
  body: z.string().trim().min(1, "설명을 입력하세요.").max(1200),
  region: regionSchema,
  /** 공개 사이트의 "안내 투어"에서 보여 주는 순서 */
  order: z.number().int().min(0),
});
export type AnnotationInput = z.infer<typeof annotationInputSchema>;

/** 공개 API가 내보내는 주석(입력값 + id와 유물 id) */
export const annotationSchema = annotationInputSchema.extend({
  id: z.string(),
  artifactId: z.string(),
});
export type Annotation = z.infer<typeof annotationSchema>;

// 소수점 셋째 자리까지 반올림
const round = (n: number) => Math.round(n * 1000) / 1000;

/** 영역을 Media Fragments 문자열로 */
export function toFragment(r: Region): string {
  return `xywh=percent:${round(r.x)},${round(r.y)},${round(r.w)},${round(r.h)}`;
}

/** Media Fragments 문자열(percent·pixel)을 백분율 영역으로. pixel이면 이미지 크기가 필요합니다. */
export function fromFragment(value: string, size?: { width: number; height: number }): Region {
  // 정규식의 괄호가 단위(percent·pixel)와 네 숫자를 잡아 냅니다. 모양이 다르면 오류를 던집니다.
  const m = value.match(/^xywh=(?:(percent|pixel):)?([\d.]+),([\d.]+),([\d.]+),([\d.]+)$/);
  if (!m) throw new Error(`알 수 없는 영역 형식: ${value}`);
  const [x, y, w, h] = m.slice(2).map(Number) as [number, number, number, number];
  if (m[1] === "percent") return { x, y, w, h };
  if (!size) throw new Error("픽셀 좌표를 바꾸려면 이미지 크기가 필요합니다.");
  return {
    x: round((x / size.width) * 100),
    y: round((y / size.height) * 100),
    w: round((w / size.width) * 100),
    h: round((h / size.height) * 100),
  };
}

/** W3C Web Annotation(JSON-LD) 형식으로 내보냅니다. 외부 뷰어·IIIF 도구와 주고받을 때 씁니다. */
export function toWebAnnotation(a: Annotation, sourceUrl: string) {
  return {
    "@context": "http://www.w3.org/ns/anno.jsonld",
    id: a.id,
    type: "Annotation",
    body: [
      { type: "TextualBody", purpose: "tagging", value: a.title },
      { type: "TextualBody", purpose: "describing", value: a.body, format: "text/plain", language: "ko" },
    ],
    target: {
      source: sourceUrl,
      selector: {
        type: "FragmentSelector",
        conformsTo: "http://www.w3.org/TR/media-frags/",
        value: toFragment(a.region),
      },
    },
  };
}

/** 주석 묶음을 W3C AnnotationPage(JSON-LD)로. 내보낸 파일을 다시 가져올 수 있습니다. */
export function toAnnotationPage(items: Annotation[], sourceUrl: string) {
  return {
    "@context": "http://www.w3.org/ns/anno.jsonld",
    type: "AnnotationPage",
    items: items.map((a) => toWebAnnotation(a, sourceUrl)),
  };
}

// 가져온 주석의 본문 하나(무엇이 들어 있을지 모르므로 값의 타입은 unknown)
type Body = { purpose?: unknown; value?: unknown };

/**
 * W3C Web Annotation JSON(AnnotationPage, 배열, 낱개)을 편집용 값으로 읽습니다.
 * 제목은 purpose가 tagging인 본문, 설명은 describing인 본문입니다. 본문이 하나뿐이면 제목과 설명에 같이 씁니다.
 * 픽셀 좌표는 이미지 크기로 백분율로 바꿉니다. 잘못된 항목이 있으면 몇 번째인지 밝혀 오류를 냅니다.
 */
export function fromWebAnnotations(data: unknown, size?: { width: number; height: number }): Omit<AnnotationInput, "order">[] {
  const record = data && typeof data === "object" ? (data as { items?: unknown; type?: unknown }) : null;
  // 세 가지 모양을 모두 받습니다: 배열 그대로, { items: [...] }(AnnotationPage), 주석 하나
  const list: unknown[] = Array.isArray(data)
    ? data
    : Array.isArray(record?.items)
      ? record.items
      : record?.type === "Annotation"
        ? [data]
        : [];
  if (list.length === 0) throw new Error("주석을 찾지 못했습니다. W3C Web Annotation JSON인지 확인해 주세요.");
  return list.map((raw, i) => {
    const label = `${i + 1}번째 주석`;
    const a = raw as { body?: unknown; target?: { selector?: { value?: unknown } } };
    const bodies = (Array.isArray(a.body) ? a.body : [a.body]).filter(Boolean) as Body[];
    const text = (purpose: string) => bodies.find((b) => b.purpose === purpose)?.value;
    const only = bodies.length === 1 ? bodies[0]?.value : undefined;
    const title = text("tagging") ?? only;
    const body = text("describing") ?? only;
    const fragment = a.target?.selector?.value;
    if (typeof title !== "string" || typeof body !== "string") throw new Error(`${label}: 제목이나 설명이 없습니다.`);
    if (typeof fragment !== "string") throw new Error(`${label}: 영역(FragmentSelector)이 없습니다.`);
    // 마지막으로 입력 스키마를 거쳐 길이·범위를 확인합니다.
    const parsed = annotationInputSchema.safeParse({ title, body, region: fromFragment(fragment, size), order: i });
    if (!parsed.success) throw new Error(`${label}: ${parsed.error.issues[0]?.message ?? "값이 올바르지 않습니다."}`);
    const { order: _order, ...rest } = parsed.data;
    return rest;
  });
}
