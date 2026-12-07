// login-page.tsx의 정적 데모용 짝입니다.

import type { Metadata } from "next";

import { Card, CardContent } from "@rizer/ui/components/card";

import { GUEST_ACCOUNT } from "@/shared/config";
import { BrandLogo } from "@/shared/ui/brand-logo";
import { MenuBar } from "@/widgets/app-shell";
import { LoginForm } from "./login-form";

// "./login-page"에서 다시 내보내면 데모 빌드가 이 파일 자신을 고르므로 여기에 둡니다.
export const metadata: Metadata = { title: "로그인" };

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1)의 로그인 화면. 서버 모드와 같은 모양으로 빌드 때 그립니다(주소 쿼리는 읽지 않음).
 * 들어올 수 있는 계정은 게스트뿐이고, 로그인은 이 브라우저 안의 세션으로 합니다(shared/auth/client.demo.ts).
 */
export function LoginPage() {
  return (
    <>
      <MenuBar />
      <main id="main" tabIndex={-1} className="flex min-h-svh flex-col items-center justify-center gap-8 px-4 pt-16 pb-12 outline-none">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex size-16 items-center justify-center rounded-[24%] border border-black/10 bg-white shadow-[0_2px_6px_rgba(0,0,0,0.2)]">
            <BrandLogo alt="" size={40} />
          </div>
          <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight text-black md:text-5xl">Rizer Archive 관리</h1>
          <p className="max-w-md text-base leading-relaxed text-black/60">
            전설 유물 아카이브의 유물·해설·주석을 관리합니다. 공개 데모라 게스트로 둘러볼 수 있습니다(읽기 전용).
          </p>
        </div>
        <Card className="w-full max-w-sm">
          <CardContent>
            <LoginForm callbackUrl="/" guest={GUEST_ACCOUNT} />
          </CardContent>
        </Card>
      </main>
    </>
  );
}
