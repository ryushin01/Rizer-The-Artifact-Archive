// 사진을 단서가 보일 만큼 확대했는지 재는 계산과, 감정 기록을 글자로 바꾸는 규칙입니다.

import type { Region } from "@rizer/domain";

/** 단서 영역이 화면에서 차지해야 하는 넓이의 비율 */
const MIN_SHARE = 0.12;
/** 단서 영역 가운데 화면에 들어와야 하는 비율 */
const MIN_VISIBLE = 0.6;
/** 사진 전체를 보는 상태에서는 찾은 것으로 치지 않습니다(사진 넓이에 대한 화면 넓이의 한도). */
const MAX_VIEW = 0.5;

/**
 * 지금 보이는 부분(view)이 단서 영역을 들여다보고 있는지. 둘 다 이미지 크기에 대한 백분율입니다.
 * 영역이 거의 다 보이고, 화면의 꽤 큰 부분을 차지할 만큼 확대했을 때만 참입니다.
 */
export function inspects(view: Region, region: Region): boolean {
  const width = Math.min(view.x + view.w, region.x + region.w) - Math.max(view.x, region.x);
  const height = Math.min(view.y + view.h, region.y + region.h) - Math.max(view.y, region.y);
  if (width <= 0 || height <= 0) return false;
  const seen = width * height;
  const viewArea = view.w * view.h;
  return viewArea <= MAX_VIEW * 100 * 100 && seen >= MIN_VISIBLE * region.w * region.h && seen >= MIN_SHARE * viewArea;
}

/** 감정 기록: 미션 slug → 맞혔는지 */
export type AppraisalRecord = ReadonlyMap<string, boolean>;

export const RECORD_KEY = "rizer.appraisals";

/** "gungnir:1,excalibur:0" 꼴로 저장한 기록을 읽습니다. 모르는 모양은 버립니다. */
export function parseRecord(text: string | null): AppraisalRecord {
  const entries = (text ?? "").split(",").flatMap((item): [string, boolean][] => {
    const [slug, result] = item.split(":");
    return slug && (result === "1" || result === "0") ? [[slug, result === "1"]] : [];
  });
  return new Map(entries);
}

export const formatRecord = (record: AppraisalRecord) => [...record].map(([slug, right]) => `${slug}:${right ? 1 : 0}`).join(",");
