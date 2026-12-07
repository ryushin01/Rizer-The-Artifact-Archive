// 로그인 화면의 서버 컴포넌트입니다.

import type { Metadata } from "next";
import { Suspense } from "react";

import { safeLocalPath } from "@rizer/domain";
import { Card, CardContent } from "@rizer/ui/components/card";

import { GUEST_PASSWORD, SEED_USERS } from "@/db/seed";
import { getDbMode } from "@/db/server";
import { BrandLogo } from "@/shared/ui/brand-logo";
import { MenuBar, ReadOnlyBanner } from "@/widgets/app-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "로그인" };

// NextAuth가 주소의 ?error=…로 알려 주는 오류 이름 → 안내 문구
const ERRORS: Record<string, string> = {
  CredentialsSignin: "이메일 또는 비밀번호가 맞지 않습니다.",
  locked: "로그인을 5번 잘못해 15분 동안 잠겼습니다. 잠시 후 다시 시도해 주세요.",
};

/** 주소 쿼리(오류, 돌아갈 곳)와 DB 상태를 읽어 로그인 폼을 그립니다. `PageProps<"/login">`은 Next.js가 라우트마다 만들어 주는 props 타입입니다. */
async function Form({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const [params, mode] = await Promise.all([searchParams, getDbMode()]);
  const error = typeof params.error === "string" ? (ERRORS[params.error] ?? "로그인하지 못했습니다.") : undefined;
  return (
    <LoginForm
      // 로그인 뒤 다른 사이트로 보내지 않게 같은 사이트 안의 경로만 받습니다("/\evil.com" 같은 값 포함).
      callbackUrl={safeLocalPath(params.callbackUrl)}
      initialError={error}
      guest={{ email: SEED_USERS.guest.email, password: GUEST_PASSWORD }}
      offline={mode === "demo"}
    />
  );
}

/** 운영 DB가 끊겨 읽기 전용 데모 모드면 로그인 전에도 알립니다. */
async function OfflineNotice() {
  return (await getDbMode()) === "demo" ? <ReadOnlyBanner offline /> : null;
}

/** 로그인 화면 */
export function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <MenuBar />
      <main id="main" tabIndex={-1} className="flex min-h-svh flex-col items-center justify-center gap-8 px-4 pt-16 pb-12 outline-none">
        <div className="flex flex-col items-center gap-4 text-center">
          {/* 앱 아이콘처럼 둥근 사각 타일에 브랜드 로고(블랙레터 R). 이름은 아래 제목이 전하므로 꾸밈 그림으로 둡니다. */}
          <div className="flex size-16 items-center justify-center rounded-[24%] border border-black/10 bg-white shadow-[0_2px_6px_rgba(0,0,0,0.2)]">
            <BrandLogo alt="" size={40} />
          </div>
          <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight text-black md:text-5xl">Rizer Archive 관리</h1>
          <p className="max-w-md text-base leading-relaxed text-black/60">
            전설 유물 아카이브의 유물·해설·주석을 관리합니다. 둘러보기만 하려면 게스트로 들어오세요.
          </p>
        </div>
        {/* 안내가 없으면(안이 비면) 이 칸 자체를 숨깁니다(empty:hidden). */}
        <div className="w-full max-w-xl empty:hidden">
          <Suspense fallback={null}>
            <OfflineNotice />
          </Suspense>
        </div>
        <Card className="w-full max-w-sm">
          <CardContent>
            <Suspense>
              <Form searchParams={searchParams} />
            </Suspense>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
