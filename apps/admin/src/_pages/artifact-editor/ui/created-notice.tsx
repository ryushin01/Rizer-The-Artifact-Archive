// 새 유물을 만든 직후의 안내입니다.

"use client";

import { useSearchParams } from "next/navigation";

import { Alert, AlertDescription } from "@rizer/ui/components/alert";

/** 새 유물을 만든 뒤 옮겨 온 편집 화면(?created=1)의 안내. 정적 데모도 같은 화면을 쓰도록 브라우저가 주소를 읽습니다. */
export function CreatedNotice() {
  if (!useSearchParams().get("created")) return null;
  return (
    <Alert>
      <AlertDescription>유물을 만들었습니다. 이제 원본 이미지를 올리세요.</AlertDescription>
    </Alert>
  );
}
