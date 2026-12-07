// 로그인 폼입니다.

"use client";

import { Eye, Loader2, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { signIn } from "@/shared/auth";
import { type FormEvent, useRef, useState, useSyncExternalStore, useTransition } from "react";

import { Button } from "@rizer/ui/components/button";
import { Field, FieldGroup, FieldLabel, FieldSeparator } from "@rizer/ui/components/field";
import { Input } from "@rizer/ui/components/input";

import { FormErrorAlert } from "@/shared/ui/form-error-alert";

// 아무것도 구독하지 않는 구독 함수(아래 hydrated에 씁니다)
const subscribeNothing = () => () => {};

/**
 * 이메일·비밀번호 로그인. 성공하면 원래 가려던 화면(callbackUrl)으로 갑니다.
 * guest가 있으면 "게스트로 둘러보기" 버튼으로 공개된 게스트 계정에 바로 로그인합니다(포트폴리오 방문자용).
 * offline(운영 DB가 끊긴 데모 모드)이면 큐레이터 로그인을 끄고 이유를 알립니다. 데모 DB에는 게스트 계정만 있습니다.
 */
export function LoginForm({
  callbackUrl,
  initialError,
  guest,
  offline = false,
}: {
  callbackUrl: string;
  initialError?: string;
  guest?: { email: string; password: string };
  offline?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState(initialError);
  const [pending, startTransition] = useTransition();
  // 하이드레이션 전에 제출하면 브라우저가 폼을 GET으로 보내 비밀번호가 주소에 실립니다. 준비될 때까지 막습니다.
  // 서버에서는 false, 브라우저에서 React가 붙은 뒤에는 true가 되는 값입니다.
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );

  // 성공하면 화면을 떠나므로 실패했을 때만 잠금을 풉니다.
  const locked = useRef(false);
  const login = (email: string, password: string) => {
    if (locked.current) return;
    locked.current = true;
    startTransition(async () => {
      // redirect: false로 불러, 결과를 받아 직접 화면을 옮깁니다(실패 안내를 이 화면에서 보이려고).
      const result = await signIn("credentials", { email, password, redirect: false });
      if (!result || result.error) {
        locked.current = false;
        setError(
          result?.error === "locked"
            ? "로그인을 5번 잘못해 15분 동안 잠겼습니다. 잠시 후 다시 시도해 주세요."
            : "이메일 또는 비밀번호가 맞지 않습니다.",
        );
        return;
      }
      // 로그인 화면을 방문 기록에 남기지 않고 옮긴 뒤, 서버 컴포넌트를 새 세션으로 다시 그리게 합니다.
      router.replace(callbackUrl);
      router.refresh();
    });
  };

  // 브라우저의 기본 제출(페이지 이동)을 막고, 폼의 값을 꺼내 로그인합니다.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    login(String(data.get("email") ?? ""), String(data.get("password") ?? ""));
  };

  return (
    // method="post": 스크립트가 붙기 전에 제출돼도 비밀번호가 주소에 실리지 않게 합니다. noValidate: 브라우저의 말풍선 검증 대신 우리 안내를 씁니다.
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <FormErrorAlert message={error} />
        <Field>
          <FieldLabel htmlFor="login-email">이메일</FieldLabel>
          {/* autoComplete로 비밀번호 관리자가 칸을 알아보게 합니다. */}
          <Input id="login-email" name="email" type="email" autoComplete="username" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="login-password">비밀번호</FieldLabel>
          <Input id="login-password" name="password" type="password" autoComplete="current-password" required />
        </Field>
        {/* 꺼진 까닭이 있으면 아래 문구를 aria-describedby로 이어 읽게 합니다. */}
        <Button type="submit" disabled={pending || !hydrated || offline} aria-describedby={offline ? "login-offline-reason" : undefined}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <LogIn aria-hidden />}
          로그인
        </Button>
        {offline && (
          <p id="login-offline-reason" className="text-sm text-black/70">
            데이터베이스에 연결할 수 없어 큐레이터 로그인은 잠시 쓸 수 없습니다. 게스트로 둘러보세요.
          </p>
        )}
        {guest && (
          <>
            <FieldSeparator>또는</FieldSeparator>
            <Button type="button" variant="outline" disabled={pending || !hydrated} onClick={() => login(guest.email, guest.password)}>
              <Eye aria-hidden />
              게스트로 둘러보기
            </Button>
          </>
        )}
      </FieldGroup>
    </form>
  );
}
