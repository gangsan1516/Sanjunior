"use client";

import { useEffect, type ReactNode } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AppNavigation } from "@/components/app-navigation";
import { EmailComposer } from "@/components/email-composer";
import { SiteFooter } from "@/components/site-footer";
import {
  ADMIN_PATH,
  CCTV_PATH,
  FEATURE_PATH,
  HOME_PATH,
  LOGIN_PATH,
  PASSWORD_PATH,
  SAJU_PATH,
  TITANIC_PATH,
  WORKSPACE_PATH,
} from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";

type Backdrop = { room: "dining" | "titanic" | "saju" | "cctv"; image: string };

// 화면마다 어울리는 방 사진과 색(index.css의 data-room)입니다. 관리자 화면과 작업실은 자체 그림이 있어 쓰지 않습니다.
function backdropFor(pathname: string): Backdrop | null {
  const isUnder = (path: string) => pathname === path || pathname.startsWith(`${path}/`);
  if (isUnder(ADMIN_PATH) || isUnder(WORKSPACE_PATH)) return null;
  if (pathname === HOME_PATH) return { room: "dining", image: "/dining/entrance.webp" };
  if (isUnder(TITANIC_PATH) || isUnder(FEATURE_PATH)) return { room: "titanic", image: "/dining/kitchen.webp" };
  if (isUnder(SAJU_PATH)) return { room: "saju", image: "/dining/fortune.webp" };
  if (isUnder(CCTV_PATH)) return { room: "cctv", image: "/dining/control.webp" };
  return { room: "dining", image: "/dining/corridor.webp" };
}

// 내용이 짧아 종이 판 없이 사진 위에 바로 올리는 화면입니다.
const OPEN_PATHS = [HOME_PATH, LOGIN_PATH, PASSWORD_PATH];

type RoomIntroContent = { number: string; staff: string; title: string; description: string; status: string };

const ROOM_INTROS: Record<string, RoomIntroContent> = {
  [TITANIC_PATH]: {
    number: "01",
    staff: "AI 셰프",
    title: "타이타닉",
    description:
      "1912년 타이타닉호 승객 명단을 재료로 생존자를 예측합니다. 데이터 손질부터 모델 학습, 생존 예측까지 코스 순서대로 맛보실 수 있습니다.",
    status: "AI 셰프가 안내 중입니다",
  },
  [SAJU_PATH]: {
    number: "02",
    staff: "AI 점쟁이",
    title: "사주풀이",
    description:
      "촛불과 수정구슬이 켜진 조용한 점술실입니다. 태어난 연·월·일·시를 네 기둥으로 세우고, 오행의 흐름으로 나의 결을 살펴봅니다.",
    status: "AI 점쟁이가 점 불을 준비 중입니다",
  },
  [CCTV_PATH]: {
    number: "03",
    staff: "AI 관제 담당",
    title: "CCTV",
    description:
      "모니터 벽 앞에서 서울 25개 자치구의 범죄와 인구, CCTV 데이터를 살펴봅니다. 새 CCTV 1,000대를 어디에 놓을지 함께 찾아봅니다.",
    status: "AI 관제 담당이 지켜보고 있습니다",
  },
};

// 방 사진이 보이는 자리에 놓는 소개입니다.
function RoomIntro({ intro }: { intro: RoomIntroContent }) {
  return (
    <section
      aria-labelledby="room-intro-title"
      className="-mx-4 bg-gradient-to-r from-black/80 via-black/45 to-transparent px-4 pt-14 pb-10 [text-shadow:0_2px_16px_#000] sm:pt-20 sm:pb-12"
    >
      <div className="mx-auto max-w-[1180px]">
        <p className="text-xs font-medium tracking-[0.3em] text-primary">
          PRIVATE ROOM {intro.number} · {intro.staff}
        </p>
        <h2 id="room-intro-title" className="mt-3 text-[clamp(2.4rem,6vw,3.6rem)] leading-tight">
          {intro.title}
        </h2>
        <div aria-hidden="true" className="mt-4 flex items-center gap-3">
          <span className="size-1.5 rotate-45 bg-primary" />
          <span className="h-px w-20 bg-gradient-to-r from-primary to-transparent" />
        </div>
        <p className="mt-5 max-w-[40rem] leading-8 break-keep">
          {intro.description}
        </p>
        <p className="mt-6 inline-flex items-center gap-3 rounded-full border bg-black/60 px-5 py-2.5 text-sm">
          <span
            aria-hidden="true"
            className="size-2 animate-pulse rounded-full bg-ring shadow-[0_0_12px_3px_rgba(236,208,154,0.5)] motion-reduce:animate-none"
          />
          {intro.status}
        </p>
      </div>
    </section>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const backdrop = backdropFor(pathname);
  const room = backdrop?.room;
  const intro = ROOM_INTROS[pathname];
  const isDarkMode = useUiStore((state) => state.isDarkMode);
  const restoreSession = useAuthStore((state) => state.restoreSession);

  useEffect(() => {
    // 팝업은 main 밖에 그려지므로 html에도 방 색을 알려 줍니다. 방 화면은 늘 어두운 색을 씁니다.
    const root = document.documentElement;
    root.classList.toggle("dark", isDarkMode || room !== undefined);
    if (room) root.dataset.room = room;
    else delete root.dataset.room;
  }, [isDarkMode, room]);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  return (
    <main
      data-room={room}
      className={`flex min-h-svh w-full flex-col px-4 pt-6 ${backdrop ? "dark isolate text-foreground" : "bg-background"}`}
    >
      {backdrop && (
        <div aria-hidden="true" className="fixed inset-0 -z-10 bg-[#0b0908]">
          <Image key={backdrop.image} src={backdrop.image} alt="" fill sizes="100vw" preload className="object-cover" />
          <div
            className={`absolute inset-0 bg-gradient-to-b ${isDarkMode ? "from-black/65 via-black/50 to-black/75" : "from-black/10 via-transparent to-black/30"}`}
          />
        </div>
      )}
      <EmailComposer />
      <div
        className={
          backdrop
            ? "-mx-4 -mt-6 border-b bg-black/60 px-4 pt-6 pb-5 backdrop-blur-sm"
            : "contents"
        }
      >
        <AppNavigation />
      </div>
      {intro && <RoomIntro intro={intro} />}
      <div
        className={
          !backdrop
            ? "contents"
            : OPEN_PATHS.includes(pathname)
              ? "flex min-h-[calc(100svh-5.5rem)] flex-1 flex-col"
              : `mx-auto flex w-full max-w-[1240px] flex-1 flex-col rounded-md border border-[#c5a059]/60 bg-background/90 px-3 pb-8 shadow-2xl sm:px-6 ${intro ? "" : "mt-32 sm:mt-60"}`
        }
      >
        {children}
      </div>
      <div
        className={
          backdrop
            ? "-mx-4 mt-10 bg-black/70 px-4 backdrop-blur-sm"
            : "mt-auto"
        }
      >
        <SiteFooter />
      </div>
    </main>
  );
}
