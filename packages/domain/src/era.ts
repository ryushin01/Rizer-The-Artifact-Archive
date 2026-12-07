// 유물이 문헌에 처음 기록된 해(recordYear)로 나누는 시대입니다. 첫 화면의 연표와 아카이브의 시대 조건이 같은 기준을 씁니다.

/** 시대 id. 주소(?era=ancient)와 공개 API의 조건에 그대로 씁니다. */
export const ERA_IDS = ["ancient", "classical", "medieval", "modern"] as const;
/** ERA_IDS의 값 하나("ancient" | …). 배열에서 타입을 뽑아 쓰면 목록을 고칠 때 타입도 함께 바뀝니다. */
export type EraId = (typeof ERA_IDS)[number];

/**
 * 시대마다 포함하는 해의 범위(양 끝 포함). 기원전은 음수입니다(기원전 750년 → -750).
 * from이나 to가 없으면 그쪽은 끝이 없습니다. DB 조건(관리 화면)과 사본 검색(전시실)이 이 값을 함께 씁니다.
 */
export const ERA_RANGES: Record<EraId, { from?: number; to?: number }> = {
  ancient: { to: -1 },
  classical: { from: 0, to: 1000 },
  medieval: { from: 1001, to: 1500 },
  modern: { from: 1501 },
};

/** 그 해가 시대 안에 드는지 */
export function inEra(year: number, era: EraId): boolean {
  const { from, to } = ERA_RANGES[era];
  // `from === undefined ||`: 시작이 없으면 아래쪽 검사를 건너뜁니다(끝도 같음).
  return (from === undefined || year >= from) && (to === undefined || year <= to);
}
