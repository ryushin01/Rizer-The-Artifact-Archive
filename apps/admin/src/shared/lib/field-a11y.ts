// 입력 칸의 접근성 속성을 만들어 주는 도우미입니다.

/**
 * 입력 칸과 그 설명·오류 문구를 잇는 속성(KWCAG 7.3.1 오류 정정, 7.3.2 레이블).
 * - 잘못된 값일 때만 aria-invalid="true"를 붙입니다(빈 칸이나 처음 값에는 붙이지 않습니다).
 * - 오류 문구는 aria-errormessage로 잇고, 화면 낭독기 지원이 고르지 않아 aria-describedby로도 함께 잇습니다.
 * - 설명 문구가 있으면 aria-describedby로 잇습니다.
 * 설명·오류 요소에는 돌려주는 descriptionId·errorId를 id로 줍니다.
 */
export function fieldA11y(id: string, { invalid, description = false }: { invalid: boolean; description?: boolean }) {
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  // 설명 id와 오류 id 가운데 있는 것만 공백으로 이어 붙입니다.
  const describedBy = [description ? descriptionId : null, invalid ? errorId : null].filter(Boolean).join(" ");
  return {
    descriptionId,
    errorId,
    control: {
      "aria-invalid": invalid ? (true as const) : undefined,
      "aria-describedby": describedBy || undefined,
      "aria-errormessage": invalid ? errorId : undefined,
    },
  };
}
