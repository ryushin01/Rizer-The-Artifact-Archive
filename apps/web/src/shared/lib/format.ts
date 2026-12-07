// 작은 표시용 도우미입니다.

/** 두 자리 번호: 1 → "01". padStart(2, "0")은 길이가 2가 될 때까지 앞에 "0"을 채웁니다. */
export const pad2 = (n: number) => String(n).padStart(2, "0");
