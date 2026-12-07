// 화면을 그리다 오류가 나면 Next.js가 대신 그리는 화면입니다(오류 경계는 클라이언트 컴포넌트여야 합니다).

"use client";

import { ErrorNotice } from "@/shared/ui/error-notice";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorNotice error={error} retry={retry} />;
}
