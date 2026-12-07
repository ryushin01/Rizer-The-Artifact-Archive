// 유물 목록에서 고른 유물을 한 번에 공개·비공개로 바꾸는 도구 줄입니다.

"use client";

import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@rizer/ui/components/button";

import { useGuardedAction } from "@/shared/lib/use-guarded-action";

import { setStatusesAction } from "../api/actions";

/**
 * 일괄 공개 폼. 표의 행마다 있는 체크박스는 표 안에 있지만 `form={formId}` 속성으로 이 폼에 속합니다
 * (HTML의 form 속성: 폼 밖의 입력칸도 그 폼과 함께 제출됨). 그래서 표는 서버 컴포넌트 그대로 두고 이 줄만 클라이언트입니다.
 *
 * - 누른 버튼의 name·value(status)가 제출 값에 함께 들어가 어느 상태로 바꿀지 알려 줍니다.
 * - 고른 수는 문서의 change 이벤트 중 이 폼에 속한 입력칸의 것만 골라 셉니다. 행 체크박스는 DOM으로는 폼 밖에 있어
 *   change가 폼까지 올라오지 않기 때문입니다.
 * - 성공하면 폼을 초기화해 체크를 풉니다. 결과는 알림(toast, role="status")으로 알립니다.
 */
export function BulkStatusForm({ formId, total }: { formId: string; total: number }) {
  // 제출 중 여부와, 두 번 눌러도 한 번만 실행하는 실행 함수
  const { pending, run } = useGuardedAction();
  // 이벤트 처리기에서 폼을 읽기 위한 ref(렌더 중에는 읽지 않음)
  const formRef = useRef<HTMLFormElement>(null);
  // 지금 고른 행의 수(도구 줄 안내와 버튼 켜기·끄기에 씀)
  const [count, setCount] = useState(0);

  /** 이 폼에 속한 행 체크박스들. form.elements에는 form 속성으로 이어진 입력칸도 들어 있습니다. */
  const boxes = () =>
    [...(formRef.current?.elements ?? [])].filter((el): el is HTMLInputElement => el instanceof HTMLInputElement && el.name === "ids");
  /** 체크된 행 수를 다시 셉니다. */
  const recount = () => setCount(boxes().filter((el) => el.checked).length);

  /**
   * ref 콜백: 폼이 붙으면 문서에 change 리스너를 달고, 떨어지면(정리 함수) 뗍니다.
   * useCallback으로 같은 함수를 유지해 렌더마다 리스너를 다시 달지 않습니다(boxes·setCount는 ref와 상태 설정 함수라 늘 같음).
   */
  const attach = useCallback((form: HTMLFormElement) => {
    formRef.current = form;
    // 이 폼에 속한 행 체크박스의 변화일 때만 고른 수를 다시 셉니다.
    const onChange = (e: Event) => {
      if (e.target instanceof HTMLInputElement && e.target.form === form && e.target.name === "ids") {
        setCount([...form.elements].filter((el) => el instanceof HTMLInputElement && el.name === "ids" && el.checked).length);
      }
    };
    document.addEventListener("change", onChange);
    // 폼이 떨어질 때 리스너를 떼고 ref도 비웁니다.
    return () => {
      document.removeEventListener("change", onChange);
      formRef.current = null;
    };
  }, []);

  /** "이 쪽 모두 고르기": 행 체크박스를 모두 켜거나 끕니다. */
  const toggleAll = (checked: boolean) => {
    for (const el of boxes()) el.checked = checked;
    recount();
  };

  /** 서버 액션을 부르고, 성공하면 고른 것을 풀고 실패하면 까닭을 알립니다. */
  const submit = (formData: FormData) =>
    run(async () => {
      const result = await setStatusesAction(formData);
      if (result.ok) {
        toast.success(result.message);
        formRef.current?.reset();
        setCount(0);
      } else toast.error(result.message);
    });

  return (
    <form
      ref={attach}
      id={formId}
      // 제출을 직접 받아 FormData를 만듭니다. 두 번째 인자(submitter)를 주면 누른 버튼의 name·value(status)가 들어갑니다.
      // action prop 대신 onSubmit을 쓰는 까닭: action은 실패해도 폼을 초기화해 고른 체크가 풀리기 때문입니다(성공했을 때만 직접 초기화).
      onSubmit={(e) => {
        e.preventDefault();
        const submitter = e.nativeEvent instanceof SubmitEvent ? e.nativeEvent.submitter : null;
        submit(new FormData(e.currentTarget, submitter));
      }}
      // 이름이 있어야 form이 랜드마크(role="form")로 잡혀 화면 낭독기에서 바로 찾아갈 수 있습니다.
      aria-label="고른 유물 공개 상태 바꾸기"
      className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2"
    >
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          // 이 쪽의 모든 행을 골랐을 때만 켜진 상태로 보입니다(하나라도 풀면 꺼짐).
          checked={count > 0 && count === total}
          onChange={(e) => toggleAll(e.target.checked)}
        />
        이 쪽 모두 고르기
      </label>
      {/* 고른 수가 바뀌면 화면 낭독기에 알립니다. */}
      <span className="text-sm text-muted-foreground" role="status">
        {count}점 고름
      </span>
      {/* 고른 것이 없거나 제출 중이면 두 버튼을 끕니다. 누른 버튼의 value가 바꿀 상태가 됩니다. */}
      <div className="ms-auto flex flex-wrap gap-2">
        <Button type="submit" name="status" value="published" size="sm" disabled={pending || count === 0}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Eye aria-hidden />}
          고른 유물 공개
        </Button>
        <Button type="submit" name="status" value="draft" size="sm" variant="outline" disabled={pending || count === 0}>
          <EyeOff aria-hidden />
          고른 유물 비공개
        </Button>
      </div>
    </form>
  );
}
