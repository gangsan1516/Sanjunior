"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Moon, ShieldCheck, Sun } from "lucide-react";
import { AppLauncher } from "@/components/app-launcher";
import { BellIcon, CrystalBallIcon } from "@/components/launcher-icons";
import { ToolsMenu } from "@/components/tools-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ADMIN_PATH,
  FEATURE_PATH,
  HOME_PATH,
  SAJU_PATH,
  WORKSPACE_PATH,
} from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";

const launcherLinks = [
  { href: FEATURE_PATH, icon: <BellIcon />, text: "피처 작업" },
  { href: SAJU_PATH, icon: <CrystalBallIcon />, text: "사주풀이" },
];

export function AppNavigation() {
  const pathname = decodeURIComponent(usePathname());
  const isDarkMode = useUiStore((state) => state.isDarkMode);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const authenticated = useAuthStore((state) => state.authenticated);
  const isAdmin = useAuthStore((state) => state.isAdmin);
  const inRestaurant = pathname === ADMIN_PATH || pathname === WORKSPACE_PATH;

  return (
    <header className="flex w-full items-center gap-3 sm:gap-4 lg:mx-auto lg:max-w-[1180px]">
      <ToolsMenu />
      <Link
        href={HOME_PATH}
        aria-label="Sanjunior 홈으로 이동"
        className="flex shrink-0 items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-ring"
      >
        {/* 클로슈(요리 덮개) 문양입니다. */}
        <svg aria-hidden="true" viewBox="0 0 48 48" className="size-11" fill="none" stroke="#d9b66f">
          <circle cx="24" cy="24" r="23" fill="#17110b" />
          <circle cx="24" cy="24" r="20" strokeOpacity="0.35" />
          <path d="M13 30a11 10 0 0 1 22 0M11 33.5h26" strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="17" r="2" fill="#d9b66f" stroke="none" />
        </svg>
        <span className="hidden sm:block">
          <span className="block font-playfair text-[10px] tracking-[0.3em] text-primary">AI FINE DINING</span>
          <span className="block font-playfair text-xl leading-tight tracking-[0.14em]">SANJUNIOR</span>
        </span>
      </Link>
      <div className="relative ml-auto min-w-0 max-w-sm flex-1">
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
      <AppLauncher items={launcherLinks} />
      {authenticated && (
        <Button variant="outline" size="sm" asChild>
          <Link href={inRestaurant ? HOME_PATH : isAdmin ? ADMIN_PATH : WORKSPACE_PATH}>
            {inRestaurant ? <House aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}
            {inRestaurant ? "홈" : isAdmin ? "관리" : "작업실"}
          </Link>
        </Button>
      )}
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
    </header>
  );
}
