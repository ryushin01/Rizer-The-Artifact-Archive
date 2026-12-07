// 화면을 그리다 오류가 났을 때의 화면입니다(app/…/error.tsx가 내보냅니다).

"use client";

import { useEffect } from "react";

import { useMessages } from "@/shared/i18n";
import { reportError } from "@/shared/lib/monitoring";
import { Button } from "@/shared/ui";

import { NotFoundPage } from "./not-found-page";

/** 화면을 그리다 오류가 나면. 오류 번호(digest)는 서버 로그와 같습니다. */
export function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useMessages().notFound;
  // error는 무엇이든 될 수 있어(unknown) 실제로 Error이고 digest라는 글자열 속성이 있는지 확인한 뒤 씁니다.
  // Next.js는 서버에서 난 오류의 내용을 브라우저로 보내지 않고, 로그와 맞춰 볼 수 있는 번호(digest)만 줍니다.
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;
  // 그려진 뒤 오류를 모니터링으로 보냅니다.
  useEffect(() => reportError(error), [error]);
  return (
    <NotFoundPage
      code="ERROR"
      title="Broken Seal"
      message={`${t.error}${digest ? t.errorCode(digest) : ""}`}
      // 기본 버튼(아카이브로) 대신 "다시 시도" 버튼을 넣습니다. retry는 Next.js가 주는 다시 그리기 함수입니다.
      action={
        <Button type="button" $variant="light" onClick={retry}>
          {t.retry}
        </Button>
      }
    />
  );
}
