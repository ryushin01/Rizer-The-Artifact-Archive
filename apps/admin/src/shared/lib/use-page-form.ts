// 화면 전체 폼(유물 편집)을 서버 액션으로 제출하는 훅입니다. React 19의 useActionState를 씁니다.

"use client";

import { type FormEvent, useActionState, useRef, useState } from "react";
import { unstable_rethrow } from "next/navigation";
import { toast } from "sonner";

import { formDataToObject, type FormState } from "./form";
import { ACTION_ERROR_MESSAGE } from "./use-guarded-action";

// 서버가 준 결과에 "몇 번째 시도인지"를 더한 상태
type PageFormState = FormState & { attempt: number };
type FormValues = Record<string, string | string[]>;

/**
 * 화면 전체를 차지하는 폼을 서버 액션으로 제출합니다.
 * 성공하면 알림을 띄우고, 실패하면 입력값과 필드 오류를 돌려줍니다.
 * attempt를 form의 key로 써서 다시 마운트해야 defaultValue가 복원됩니다.
 * 액션이 던지면(연결 끊김, 서버 오류) 오류 화면으로 넘기지 않고 입력값을 그대로 둔 채 안내합니다.
 */
export function usePageForm(action: (prev: FormState, formData: FormData) => Promise<FormState>, defaults: FormValues) {
  // pending은 다음 렌더에야 true가 되어 빠른 연속 클릭을 못 막으므로 ref로 잠급니다.
  // 성공해서 화면을 떠나는 경우(redirect)에는 잠금을 풀지 않습니다(이동 신호를 다시 던지므로 아래에 닿지 않습니다).
  const locked = useRef(false);
  // useActionState(액션, 처음 상태): 폼의 action에 넘길 함수(formAction), 액션이 돌려준 최신 상태(state), 처리 중인지(pending)를 줍니다.
  const [state, formAction, pending] = useActionState(
    async (prev: PageFormState, formData: FormData): Promise<PageFormState> => {
      let result: FormState;
      try {
        result = await action(prev, formData);
      } catch (error) {
        unstable_rethrow(error);
        console.error(error);
        result = { status: "error", formError: ACTION_ERROR_MESSAGE, fieldErrors: {}, values: formDataToObject(formData) };
      }
      locked.current = false;
      // 제출할 때마다 시도 번호를 올립니다. 폼의 key가 바뀌어 폼이 새로 그려집니다.
      const attempt = prev.attempt + 1;
      if (result.status === "success") {
        toast.success(result.message);
        return { status: "idle", attempt };
      }
      if (result.status === "error" && result.formError) toast.error(result.formError);
      return { ...result, attempt };
    },
    { status: "idle", attempt: 0 },
  );
  // 마지막으로 고친 때의 시도 번호. 저장에 성공하면 시도 번호가 바뀌어 저장한 것으로 봅니다. 실패하면 아직 저장하지 않은 것입니다.
  const [touchedAt, setTouchedAt] = useState<number | null>(null);
  const dirty = touchedAt !== null && (touchedAt === state.attempt || state.status === "error");
  // 실패했으면 서버가 돌려준 오류와 입력값을, 아니면 처음 값을 씁니다.
  const errors = state.status === "error" ? state.fieldErrors : {};
  const values = state.status === "error" ? state.values : defaults;

  /** form의 onSubmit. 처리 중이면 제출을 막습니다. */
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (locked.current) event.preventDefault();
    else locked.current = true;
  };

  return {
    formAction,
    onSubmit,
    /** form의 onChange. 고쳤다고 기록합니다(저장하지 않고 떠날 때 묻는 데 씁니다). */
    onChange: () => setTouchedAt(state.attempt),
    dirty,
    /** 저장에 실패해 보낸 값을 다시 그리고 있습니다(고친 것이 없어도 그 값은 보낼 때의 화면 내용입니다). */
    failed: state.status === "error",
    pending,
    formKey: state.attempt,
    formError: state.status === "error" ? state.formError : undefined,
    // 칸의 값(글자), 그 칸이 틀렸는지, 그 칸의 오류 문구들을 꺼내는 도우미
    text(name: string) {
      const v = values[name];
      return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
    },
    invalid(name: string) {
      return Boolean(errors[name]?.length);
    },
    errors(name: string) {
      return errors[name]?.map((message) => ({ message }));
    },
    // 오류가 있는 칸의 수
    errorCount: Object.values(errors).filter((e) => e?.length).length,
  };
}
