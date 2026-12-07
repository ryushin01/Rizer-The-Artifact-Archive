// Dock 오른쪽 끝의 계정 메뉴입니다.

"use client";

import { Contact, LogOut } from "lucide-react";
import { signOut } from "@/shared/auth";
import { useTransition } from "react";

import { Badge } from "@rizer/ui/components/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@rizer/ui/components/dropdown-menu";

import { ROLE_LABEL, type User } from "@/entities/user";

import { DockLabel, dockTile } from "./dock-tile";

/** Dock 맨 오른쪽의 계정 타일. 누르면 위로 계정 메뉴가 열립니다. */
export function UserMenu({ user }: { user: User }) {
  const [pending, startTransition] = useTransition();
  // 로그아웃하는 동안 버튼을 끕니다(pending).
  const logout = () => startTransition(() => signOut({ callbackUrl: "/login" }));

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        // 이름은 보이는 이름표(이름·역할)에서 오고 "계정 메뉴"를 화면 낭독기에만 더합니다. aria-label로 덮으면 보이는 글자와
        // 이름이 어긋나 음성 입력으로 고르기 어렵습니다(KWCAG 6.5.3).
        // render prop: Base UI(shadcn의 바탕)에서 "이 요소로 그려 달라"고 넘기는 방법입니다. 동작은 Trigger가, 모양은 우리 button이 맡습니다.
        render={<button type="button" disabled={pending} className={dockTile("green")} />}
      >
        <Contact aria-hidden />
        <DockLabel>
          {user.name} · {ROLE_LABEL[user.role]}
          <span className="sr-only">계정 메뉴</span>
        </DockLabel>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="end" sideOffset={12} className="min-w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-black">
              {user.name}
              <Badge variant="secondary">{ROLE_LABEL[user.role]}</Badge>
            </span>
            <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={logout}>
          <LogOut />
          로그아웃
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
