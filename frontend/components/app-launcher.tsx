"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LayoutGrid, LogIn, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { LOGIN_PATH } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";

type LauncherItem = { href: string; icon: string; text: string };

const itemClassName =
  "flex w-full flex-col items-center gap-1 rounded-md p-2 text-xs hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

export function AppLauncher({
  items,
  className,
}: {
  items: readonly LauncherItem[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const authenticated = useAuthStore((state) => state.authenticated);
  const userName = useAuthStore((state) => state.userName);
  const checkingSession = useAuthStore((state) => state.checkingSession);
  const logout = useAuthStore((state) => state.logout);
  const clearErrors = useAuthStore((state) => state.clearErrors);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="앱 런처 열기"
          className={className}
        >
          <LayoutGrid aria-hidden="true" className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-3">
        {userName && (
          <p className="mb-2 truncate px-1 text-sm font-medium">{userName}님</p>
        )}
        <p className="mb-2 px-1 text-xs font-medium text-muted-foreground">
          프로젝트
        </p>
        <ul className="grid grid-cols-3 gap-1">
          <li>
            {authenticated ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  void logout();
                }}
                disabled={checkingSession}
                className={itemClassName}
              >
                <LogOut aria-hidden="true" className="size-6" />
                <span>로그아웃</span>
              </button>
            ) : (
              <Link
                href={LOGIN_PATH}
                onClick={() => {
                  setOpen(false);
                  clearErrors();
                }}
                aria-disabled={checkingSession}
                className={itemClassName}
              >
                <LogIn aria-hidden="true" className="size-6" />
                <span>로그인</span>
              </Link>
            )}
          </li>
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                className={itemClassName}
              >
                <Image
                  src={item.icon}
                  alt=""
                  width={32}
                  height={20}
                  className="h-6 w-8 object-contain dark:invert"
                />
                <span>{item.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
