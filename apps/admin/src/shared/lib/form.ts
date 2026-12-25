// 폼과 서버 액션이 주고받는 값의 타입과 도우미입니다.

import { z } from "zod";

/** 폼 서버 액션의 결과. 실패하면 입력값을 돌려줘 폼을 복원합니다. status로 갈리는 판별 유니언입니다. */
export type FormState =
  | { status: "idle" }
  | { status: "success"; message: string }
  | {
      status: "error";
      formError?: string;
      fieldErrors: Partial<Record<string, string[]>>;
      values: Record<string, string | string[]>;
    };

/** 메뉴 등에서 바로 실행하는 액션의 결과 */
export type ActionResult = { ok: boolean; message: string };

/** 저장은 됐지만 공개 사이트에 알리지 못했을 때 성공 안내 뒤에 붙이는 말 */
export const WEB_STALE_NOTICE = "공개 사이트에는 아직 반영되지 않았습니다. 잠시 뒤 다시 저장해 주세요.";

/** 공개 사이트에 알리지 못했으면(notified가 false) 성공 안내 뒤에 그 사실을 덧붙입니다. */
export const withWebNotice = (message: string, notified: boolean) => (notified ? message : `${message} ${WEB_STALE_NOTICE}`);

/** 낙관적 잠금에 걸렸을 때(화면을 연 뒤 다른 곳에서 먼저 저장함)의 안내 */
export const CONFLICT_MESSAGE =
  "이 화면을 연 뒤 다른 곳에서 먼저 저장했습니다. 덮어쓰지 않았습니다. 고친 내용을 따로 적어 두고 새로 고친 뒤 다시 저장해 주세요.";

/** 저장 기준이 없거나 잘못된 요청(낙관적 잠금을 건너뛰지 않도록 저장하지 않습니다) */
export const MISSING_VERSION_MESSAGE = "저장 기준(화면을 연 때의 버전)을 받지 못해 저장하지 않았습니다. 새로 고친 뒤 다시 저장해 주세요.";

/** 폼·편집기가 보낸 버전(낙관적 잠금 기준, 0 이상의 정수). 없거나 잘못된 값이면 undefined입니다. */
export function expectedVersion(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : typeof value === "string" && /^\d+$/.test(value) ? Number(value) : Number.NaN;
  return Number.isSafeInteger(n) && n >= 0 ? n : undefined;
}

/** FormData → 객체. 같은 이름이 여러 번 오면 배열로 모읍니다. */
export function formDataToObject(formData: FormData) {
  const result: Record<string, string | string[]> = {};
  for (const key of new Set(formData.keys())) {
    const values = formData.getAll(key).map(String);
    result[key] = values.length > 1 ? values : values[0];
  }
  return result;
}

/** 실패 상태를 만듭니다. 글자를 넘기면 폼 전체의 안내, Zod 오류를 넘기면 칸별 오류가 됩니다. */
export function formError(values: Record<string, string | string[]>, error: z.ZodError | string): FormState {
  return typeof error === "string"
    ? { status: "error", formError: error, fieldErrors: {}, values }
    : {
        status: "error",
        fieldErrors: z.flattenError(error).fieldErrors,
        values,
      };
}
