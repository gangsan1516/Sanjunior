"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HOME_PATH, LOGIN_PATH, SAJU_PATH, TITANIC_PATH } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";

const menuItemClassName =
  "border-r bg-background px-4 py-1 text-center text-sm last:border-r-0";

const projectLinks = [
  { label: "One", href: TITANIC_PATH, icon: "/ship-icon.png", text: "타이타닉" },
  { label: "Two", href: SAJU_PATH, icon: "/tiger-icon.png", text: "사주풀이" },
];

export function AppNavigation() {
  const pathname = decodeURIComponent(usePathname());
  const authenticated = useAuthStore((state) => state.authenticated);
  const checkingSession = useAuthStore((state) => state.checkingSession);
  const logout = useAuthStore((state) => state.logout);
  const clearErrors = useAuthStore((state) => state.clearErrors);
  const isDarkMode = useUiStore((state) => state.isDarkMode);
  const toggleTheme = useUiStore((state) => state.toggleTheme);

  return (
    <>
      <header className="flex w-full items-center gap-3 lg:ml-[14%] lg:mr-auto lg:w-[830px] lg:gap-6">
        <Button variant="ghost" size="icon" aria-label="홈으로 이동" asChild>
          <Link href={HOME_PATH}>
            <svg
              aria-hidden="true"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8" />
            </svg>
          </Link>
        </Button>
        <span>Sanjunior</span>
        <div className="relative min-w-0 flex-1">
          <svg
            aria-hidden="true"
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <Input aria-label="검색" placeholder="search" className="pl-9" />
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={isDarkMode ? "라이트 모드로 전환" : "다크 모드로 전환"}
          aria-pressed={isDarkMode}
          onClick={toggleTheme}
        >
          {isDarkMode ? (
            <Sun aria-hidden="true" className="size-4" />
          ) : (
            <Moon aria-hidden="true" className="size-4" />
          )}
        </Button>
        {checkingSession ? (
          <Button variant="outline" className="lg:ml-10" disabled>
            확인 중...
          </Button>
        ) : authenticated ? (
          <Button variant="outline" className="lg:ml-10" onClick={logout}>
            로그아웃
          </Button>
        ) : (
          <Button variant="outline" className="lg:ml-10" asChild>
            <Link href={LOGIN_PATH} onClick={clearErrors}>
              로그인
            </Link>
          </Button>
        )}
      </header>
      <nav
        aria-label="메인 메뉴"
        className="mt-5 grid w-full grid-cols-5 overflow-hidden rounded-md border lg:ml-[19%] lg:mr-auto lg:w-[650px]"
      >
        {projectLinks.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            aria-current={pathname === item.href ? "page" : undefined}
            className={`flex w-full flex-col items-center ${menuItemClassName} focus-visible:outline-2 focus-visible:outline-ring`}
          >
            <Image
              src={item.icon}
              alt=""
              width={32}
              height={20}
              className="mx-auto h-5 w-8 object-contain dark:invert"
            />
            <span className="text-[10px] leading-3">{item.text}</span>
          </Link>
        ))}
        {["Three", "Four", "Five"].map((label) => (
          <div key={label} className={menuItemClassName}>
            {label}
          </div>
        ))}
      </nav>
    </>
  );
}
