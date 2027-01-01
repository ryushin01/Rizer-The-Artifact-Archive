// 사진을 단서가 보일 만큼 확대했는지 재는 계산과, 감정 기록을 글자로 바꾸는 규칙입니다.

import type { Region } from "@rizer/domain";

/** 단서 영역이 화면의 가로나 세로에서 차지해야 하는 비율 */
const MIN_SPAN = 0.5;
/** 단서 영역 가운데 화면에 들어와야 하는 비율 */
const MIN_VISIBLE = 0.8;

/**
 * 지금 보이는 부분(view)이 단서 영역을 들여다보고 있는지. 둘 다 이미지 크기에 대한 백분율입니다.
 * 영역이 거의 다 보이고, 가로나 세로 한쪽이 화면을 절반 넘게 채울 만큼 확대했을 때만 참입니다.
 * 넓이로 재면 길쭉한 영역이나 세로로 긴 휴대폰 화면에서는 아무리 맞춰도 모자라므로 한쪽 길이로 봅니다.
 * 사진 전체를 볼 때 찾은 것이 되지 않도록, 단서 영역의 가로세로는 모두 50보다 작아야 합니다.
 */
export function inspects(view: Region, region: Region): boolean {
  const width = Math.min(view.x + view.w, region.x + region.w) - Math.max(view.x, region.x);
  const height = Math.min(view.y + view.h, region.y + region.h) - Math.max(view.y, region.y);
  if (width <= 0 || height <= 0) return false;
  const span = Math.max(region.w / view.w, region.h / view.h);
  return span >= MIN_SPAN && width * height >= MIN_VISIBLE * region.w * region.h;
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
