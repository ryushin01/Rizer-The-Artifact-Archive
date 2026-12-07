// 로그인한 뒤의 화면들을 감싸는 레이아웃입니다(라우트 그룹 (console)).

import type { ReactNode } from "react";
import { Suspense } from "react";

import { getDbMode } from "@/db/server";
import { getCurrentUser } from "@/server/auth/current-user";
import { SessionGate } from "@/shared/auth";
import { webUrl } from "@/shared/config";
import { Dock, MenuBar, ReadOnlyBanner, UserMenu } from "@/widgets/app-shell";

// 로그인한 사용자를 읽어 계정 메뉴를 그립니다. 세션 쿠키를 읽으므로 Suspense 안에서 씁니다.
async function Account() {
  return <UserMenu user={await getCurrentUser()} />;
}

/** 운영 DB가 끊겨 읽기 전용 데모 모드로 열렸으면 모든 화면 위쪽에 알립니다. */
async function OfflineNotice() {
  return (await getDbMode()) === "demo" ? <ReadOnlyBanner offline /> : null;
}

/** 로그인한 화면의 틀: 위쪽 메뉴 막대, 가운데 본문, 아래쪽 Dock(데스크톱 운영체제 모양) */
export function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* 정적 데모는 브라우저의 게스트 세션을 확인합니다(서버 모드는 getCurrentUser가 세션 쿠키로 확인하므로 하는 일이 없습니다). */}
      <SessionGate />
      <MenuBar />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-8 px-4 pt-16 pb-36 outline-none md:px-8"
      >
        {/* DB 상태를 기다리느라 본문이 늦어지지 않게 Suspense로 감쌉니다. */}
        <Suspense fallback={null}>
          <OfflineNotice />
        </Suspense>
        {children}
      </main>
      <Dock
        siteUrl={webUrl()}
        // 계정 메뉴는 "슬롯"으로 넘깁니다. Dock은 클라이언트 컴포넌트지만, 서버에서 그린 결과를 props로 받아 그 자리에 끼웁니다.
        // 기다리는 동안에는 같은 크기의 빈 타일을 보여 Dock의 너비가 흔들리지 않게 합니다.
        account={
          <Suspense fallback={<span aria-hidden className="size-10 rounded-[24%] bg-black/5" />}>
            <Account />
          </Suspense>
        }
      />
    </>
  );
}
