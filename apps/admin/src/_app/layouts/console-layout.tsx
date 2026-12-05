import type { ReactNode } from "react";
import { Suspense } from "react";

import { getDbMode } from "@/db/server";
import { getCurrentUser } from "@/server/auth/current-user";
import { SessionGate } from "@/shared/auth";
import { webUrl } from "@/shared/config";
import { Dock, MenuBar, ReadOnlyBanner, UserMenu } from "@/widgets/app-shell";

async function Account() {
  return <UserMenu user={await getCurrentUser()} />;
}

/** 운영 DB가 끊겨 읽기 전용 데모 모드로 열렸으면 모든 화면 위쪽에 알린다. */
async function OfflineNotice() {
  return (await getDbMode()) === "demo" ? <ReadOnlyBanner offline /> : null;
}

/** 로그인한 화면의 틀: 위쪽 메뉴 막대, 가운데 본문, 아래쪽 Dock(데스크톱 운영체제 모양) */
export function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* 정적 데모는 브라우저의 게스트 세션을 확인한다(서버 모드는 getCurrentUser가 세션 쿠키로 확인하므로 하는 일이 없다). */}
      <SessionGate />
      <MenuBar />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-8 px-4 pt-16 pb-36 outline-none md:px-8"
      >
        <Suspense fallback={null}>
          <OfflineNotice />
        </Suspense>
        {children}
      </main>
      <Dock
        siteUrl={webUrl()}
        account={
          <Suspense fallback={<span aria-hidden className="size-10 rounded-[24%] bg-black/5" />}>
            <Account />
          </Suspense>
        }
      />
    </>
  );
}
