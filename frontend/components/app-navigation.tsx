"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cctv, House, Moon, ShieldCheck, Sun } from "lucide-react";
import { AppLauncher } from "@/components/app-launcher";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ADMIN_PATH,
  CCTV_PATH,
  FEATURE_PATH,
  HOME_PATH,
  SAJU_PATH,
  TITANIC_PATH,
  WORKSPACE_PATH,
} from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";

const menuItemClassName =
  "border-r bg-background px-4 py-1 text-center text-sm last:border-r-0";

const projectLinks = [
  { label: "One", href: TITANIC_PATH, icon: "/ship-icon.png", text: "타이타닉" },
  { label: "Two", href: SAJU_PATH, icon: "/tiger-icon.png", text: "사주풀이" },
];

const launcherLinks = [
  { href: FEATURE_PATH, icon: "/ship-icon.png", text: "피처 작업" },
  { href: SAJU_PATH, icon: "/tiger-icon.png", text: "사주풀이" },
];

export function AppNavigation() {
  const pathname = decodeURIComponent(usePathname());
  const isDarkMode = useUiStore((state) => state.isDarkMode);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const authenticated = useAuthStore((state) => state.authenticated);
  const isAdmin = useAuthStore((state) => state.isAdmin);
  const inRestaurant = pathname === ADMIN_PATH || pathname === WORKSPACE_PATH;

  return (
    <>
      <header className="flex w-full items-center gap-3 lg:mx-auto lg:w-[830px] lg:gap-6">
        <Button variant="ghost" size="icon" aria-label="홈으로 이동" asChild>
          <Link href={HOME_PATH}>
            <svg aria-hidden="true" className="size-7" viewBox="0 0 64 64">
              <rect width="64" height="64" rx="14" fill="#f9fafb" stroke="#e5e7eb" strokeWidth="2" />
              <circle cx="42" cy="22" r="7" fill="#059669" />
              <path d="M6 50 L24 24 L34 38 L42 30 L58 50 Z" fill="#111827" />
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
        <AppLauncher items={launcherLinks}className="lg:ml-10" />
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
      {!inRestaurant && (
        <nav
          aria-label="메인 메뉴"
          className="mt-5 grid w-full grid-cols-5 overflow-hidden rounded-md border lg:mx-auto lg:w-[650px]"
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
          <Link
            href={CCTV_PATH}
            aria-current={pathname === CCTV_PATH ? "page" : undefined}
            className={`flex w-full flex-col items-center ${menuItemClassName} focus-visible:outline-2 focus-visible:outline-ring`}
          >
            <Cctv aria-hidden="true" className="mx-auto h-5 w-8" />
            <span className="text-[10px] leading-3">CCTV</span>
          </Link>
          {["Four", "Five"].map((label) => (
            <div key={label} className={menuItemClassName}>
              {label}
            </div>
          ))}
        </nav>
      )}
    </>
  );
}
