// 오류 화면입니다. app/error.tsx와 app/global-error.tsx가 함께 씁니다.

"use client";

import { House, RotateCw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button, buttonVariants } from "@rizer/ui/components/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@rizer/ui/components/card";

// 화면 가운데에 놓는 배치 클래스
const LAYOUT = "flex flex-1 items-center justify-center p-6";

/**
 * 오류 화면. 오류 번호는 서버 로그의 digest와 같아서 문의를 받으면 로그를 찾을 수 있습니다.
 * 이미 `<main>` 안에 그릴 때(백오피스 레이아웃)는 insideMain을 넘겨 `<main>`이 겹치지 않게 합니다.
 */
export function ErrorNotice({ error, retry, insideMain = false }: { error: unknown; retry: () => void; insideMain?: boolean }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // 실제로 Error이고 digest라는 글자열 속성이 있을 때만 씁니다(타입 단언 없이 확인).
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;

  // 두 경우(main 안·밖)가 함께 쓰는 카드. JSX도 값이라 변수에 담아 둘 수 있습니다.
  const card = (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TriangleAlert className="size-5 text-destructive" />
          화면을 불러오지 못했습니다
        </CardTitle>
        <CardDescription>
          잠시 후 다시 시도해주세요. 계속되면 {digest ? "아래 오류 번호를 " : ""}관리자에게 알려주세요.
          {digest && <span className="mt-2 block font-mono text-xs">오류 번호: {digest}</span>}
        </CardDescription>
      </CardHeader>
      <CardFooter className="gap-2">
        <Button onClick={retry}>
          <RotateCw />
          다시 시도
        </Button>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          <House />
          대시보드로 이동
        </Link>
      </CardFooter>
    </Card>
  );

  if (insideMain) return <div className={LAYOUT}>{card}</div>;
  return (
    <main id="main" tabIndex={-1} className={LAYOUT}>
      {card}
    </main>
  );
}
