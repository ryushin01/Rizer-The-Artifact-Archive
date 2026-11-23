import type { ReactNode } from "react";
import { Suspense } from "react";

import { getCurrentUser } from "@/server/auth/current-user";
import { webUrl } from "@/shared/config";
import { Dock, MenuBar, UserMenu } from "@/widgets/app-shell";

async function Account() {
  return <UserMenu user={await getCurrentUser()} />;
}

/** 로그인한 화면의 틀: 위쪽 메뉴 막대, 가운데 본문, 아래쪽 Dock(데스크톱 운영체제 모양) */
export function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <MenuBar />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-8 px-4 pt-16 pb-36 outline-none md:px-8"
      >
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
