"use client";

import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BriefcaseBusiness, DoorOpen, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminFetch, MailManager, type InboxPage } from "@/components/mail-manager";
import { ADMIN_GAME_LAB_PATH, ADMIN_SAJU_PATH, WORKSPACE_PATH } from "@/lib/routes";

// 아이소메트릭 식당 장면입니다. 바닥 격자 (0~10, 0~10)를 화면 좌표로 바꿉니다.
const ORIGIN_X = 400;
const ORIGIN_Y = 170;
const CELL = 36;
const WALL_HEIGHT = 150;
const ENTER_DELAY_MS = 1200;
// 마지막으로 확인한 문의 메일의 created_at입니다. 이보다 나중에 온 메일만 머리 위 숫자로 셉니다.
const MAIL_SEEN_KEY = "mail_last_seen_at";

function readSeenAt(): string | null {
  try {
    return localStorage.getItem(MAIL_SEEN_KEY);
  } catch {
    return null;
  }
}

export type Point = [number, number];
type RobotRole = "chef" | "fortune" | "server" | "cashier";

function iso(x: number, y: number, lift = 0): Point {
  return [ORIGIN_X + (x - y) * CELL, ORIGIN_Y + ((x + y) * CELL) / 2 - lift];
}

function points(list: Point[]): string {
  return list.map(([x, y]) => `${x},${y}`).join(" ");
}

type RobotSpec = {
  role: RobotRole;
  title: string;
  working: string;
  accent: string;
  work_at: Point;
  gather_at: Point;
};

const SERVER_START = iso(2.4, 4.6);
const SERVER_END = iso(3.6, 7.0);

// 점쟁이 테이블입니다. 점쟁이는 대표님이 들어오면 입구 대신 테이블 뒤에 앉습니다.
const FORTUNE_TABLE = { x: 7.7, y: 3.3, w: 1.2, d: 1.0, h: 30 };

const ROBOTS: RobotSpec[] = [
  { role: "chef", title: "요리 담당", working: "요리 중", accent: "#ef5b4f", work_at: iso(1.9, 3), gather_at: [236, 410] },
  { role: "fortune", title: "점 볼 준비 중", working: "설거지 중", accent: "#6366f1", work_at: iso(7, 1.9), gather_at: iso(7.75, 3.25) },
  { role: "server", title: "서빙 담당", working: "서빙 중", accent: "#8b5cf6", work_at: SERVER_START, gather_at: [302, 443] },
  { role: "cashier", title: "메일 담당", working: "메일 정리 중", accent: "#10b981", work_at: iso(8.6, 6.0), gather_at: [368, 476] },
];

export const SCENE_STYLE = `
.ar-scene .ar-move { transition: transform 1.6s cubic-bezier(.45,0,.2,1); }
.ar-scene .ar-bob { animation: ar-bob 1.4s ease-in-out infinite; }
.ar-scene .ar-stir { transform-box: fill-box; transform-origin: 20% 10%; animation: ar-stir .9s ease-in-out infinite; }
.ar-scene .ar-scrub { transform-box: fill-box; transform-origin: 50% 10%; animation: ar-scrub .5s ease-in-out infinite; }
.ar-scene .ar-glow { animation: ar-glow 1.6s ease-in-out infinite; }
.ar-scene .ar-type { animation: ar-type .4s steps(2) infinite; }
.ar-scene .ar-walk { animation: ar-walk 5s ease-in-out infinite; }
.ar-scene .ar-steam { animation: ar-rise 2.4s ease-out infinite; }
.ar-scene .ar-bubble { animation: ar-rise 1.8s ease-out infinite; }
.ar-scene .ar-work-only { transition: opacity .6s; }
.ar-scene .ar-gather-only { opacity: 0; transition: opacity .6s 1.2s; }
.ar-scene .ar-door { transition: opacity .8s; }
.ar-scene .ar-wave { transform-box: fill-box; transform-origin: 50% 90%; }
.ar-scene[data-gathered="true"] .ar-work-only { opacity: 0; }
.ar-scene[data-gathered="true"] .ar-gather-only { opacity: 1; }
.ar-scene[data-gathered="true"] .ar-door { opacity: 0; }
.ar-scene[data-gathered="true"] .ar-bob,
.ar-scene[data-gathered="true"] .ar-stir,
.ar-scene[data-gathered="true"] .ar-scrub,
.ar-scene[data-gathered="true"] .ar-type,
.ar-scene[data-gathered="true"] .ar-walk { animation: none; }
.ar-scene[data-gathered="true"] .ar-wave { animation: ar-wave .8s ease-in-out 1.6s 3; }
@keyframes ar-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
@keyframes ar-stir { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-24deg); } }
@keyframes ar-scrub { 0%, 100% { transform: rotate(-12deg); } 50% { transform: rotate(14deg); } }
@keyframes ar-glow { 0%, 100% { opacity: .25; } 50% { opacity: .8; } }
@keyframes ar-type { 0% { transform: translateY(0); } 100% { transform: translateY(2px); } }
@keyframes ar-walk {
  0%, 10% { transform: translate(0, 0); }
  45%, 60% { transform: translate(${SERVER_END[0] - SERVER_START[0]}px, ${SERVER_END[1] - SERVER_START[1]}px); }
  95%, 100% { transform: translate(0, 0); }
}
@keyframes ar-rise { 0% { transform: translateY(0); opacity: 0; } 20% { opacity: .8; } 100% { transform: translateY(-26px); opacity: 0; } }
@keyframes ar-wave { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-150deg); } }
@media (prefers-reduced-motion: reduce) {
  .ar-scene * { animation: none !important; transition-duration: 0s !important; transition-delay: 0s !important; }
}
`;

export const OUTLINE = "#8a97b4";

// 바닥 격자 위에 상자(가구)를 그립니다. 보이는 윗면·앞왼쪽 면·앞오른쪽 면만 칠합니다.
function IsoBox({
  x, y, w, d, h, base = 0, top, left, right,
}: {
  x: number; y: number; w: number; d: number; h: number; base?: number; top: string; left: string; right: string;
}) {
  const backTop = iso(x, y, base + h);
  const rightTop = iso(x + w, y, base + h);
  const frontTop = iso(x + w, y + d, base + h);
  const leftTop = iso(x, y + d, base + h);
  const rightBottom = iso(x + w, y, base);
  const frontBottom = iso(x + w, y + d, base);
  const leftBottom = iso(x, y + d, base);
  return (
    <g stroke={OUTLINE} strokeWidth={1} strokeLinejoin="round">
      <polygon points={points([leftTop, frontTop, frontBottom, leftBottom])} fill={left} />
      <polygon points={points([frontTop, rightTop, rightBottom, frontBottom])} fill={right} />
      <polygon points={points([backTop, rightTop, frontTop, leftTop])} fill={top} />
    </g>
  );
}

function Plant({ at, scale = 1 }: { at: Point; scale?: number }) {
  const [x, y] = at;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx={0} cy={0} rx={16} ry={6} fill="#000" opacity={0.1} />
      <path d="M-12 -24 L12 -24 L9 0 L-9 0 Z" fill="#f3a683" stroke={OUTLINE} />
      {[[-12, -46, -20], [0, -56, 0], [12, -46, 20], [-6, -40, -35], [7, -40, 35]].map(([cx, cy, rotate]) => (
        <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={7} ry={16} fill="#5bbf8a" stroke="#3f9a6c" transform={`rotate(${rotate} ${cx} ${cy})`} />
      ))}
    </g>
  );
}

function RobotAccessory({ role, accent }: { role: RobotRole; accent: string }) {
  if (role === "chef") {
    return (
      <>
        <polygon points="-10,-46 10,-46 0,-36" fill={accent} />
        <rect x={-13} y={-92} width={26} height={13} rx={3} fill="#fff" stroke={OUTLINE} />
        {[[-9, -97], [0, -101], [9, -97]].map(([cx, cy]) => (
          <circle key={cx} cx={cx} cy={cy} r={8} fill="#fff" stroke={OUTLINE} />
        ))}
        <rect x={-12} y={-92} width={24} height={6} fill="#fff" />
      </>
    );
  }
  if (role === "fortune") {
    // 평소에는 앞치마와 안테나를 단 설거지 담당이고, 대표님이 들어오면 고깔모자와 망토의 점쟁이로 바뀝니다.
    return (
      <>
        <g className="ar-work-only">
          <line x1={0} y1={-80} x2={0} y2={-89} stroke={OUTLINE} strokeWidth={2} />
          <circle cx={0} cy={-91} r={4} fill="#3b82f6" />
          <path d="M-14 -38 H14 V-16 Q0 -10 -14 -16 Z" fill="#3b82f6" opacity={0.85} />
          <rect x={-6} y={-34} width={12} height={8} rx={2} fill="#fff" opacity={0.7} />
        </g>
        <g className="ar-gather-only">
          <path d="M-14 -38 H14 V-16 Q0 -10 -14 -16 Z" fill={accent} opacity={0.85} />
          <circle cx={0} cy={-28} r={4} fill="#fde68a" />
          <circle cx={2} cy={-29.5} r={3.5} fill={accent} />
          <polygon points="-19,-80 19,-80 3,-108" fill={accent} stroke="#3730a3" strokeLinejoin="round" />
          <ellipse cx={0} cy={-80} rx={24} ry={4.5} fill="#4338ca" />
          <text x={2} y={-88} textAnchor="middle" fontSize={10} fill="#fde68a">★</text>
          <circle cx={3} cy={-108} r={3} fill="#fde68a" />
        </g>
      </>
    );
  }
  if (role === "server") {
    return (
      <>
        <path d="M-15 -44 L-4 -44 L0 -30 L4 -44 L15 -44 L15 -18 L-15 -18 Z" fill="#33395a" />
        <polygon points="-7,-46 0,-42 -7,-38" fill={accent} />
        <polygon points="7,-46 0,-42 7,-38" fill={accent} />
        <circle cx={0} cy={-42} r={2} fill={accent} />
      </>
    );
  }
  return (
    <>
      <path d="M-22 -66 Q0 -96 22 -66" fill="none" stroke="#33395a" strokeWidth={3} />
      <rect x={-26} y={-70} width={7} height={11} rx={3} fill="#33395a" />
      <path d="M-22 -60 Q-22 -52 -12 -52" fill="none" stroke="#33395a" strokeWidth={2} />
      <circle cx={-11} cy={-52} r={2.5} fill={accent} />
      <rect x={-12} y={-38} width={24} height={14} rx={3} fill={accent} opacity={0.85} />
      <text x={0} y={-28} textAnchor="middle" fontSize={8} fontWeight={700} fill="#fff">AI</text>
    </>
  );
}

// 오른손이 하는 일입니다. 모이면 일을 멈추고 왼손으로 인사합니다.
function RobotRightHand({ role, accent }: { role: RobotRole; accent: string }) {
  if (role === "chef") {
    return (
      <g className="ar-stir">
        <rect x={16} y={-42} width={8} height={22} rx={4} fill="#fff" stroke={OUTLINE} />
        <line x1={22} y1={-22} x2={36} y2={-34} stroke="#6b5b4b" strokeWidth={3} strokeLinecap="round" />
        <ellipse cx={42} cy={-36} rx={10} ry={4} fill="#3b3f52" />
      </g>
    );
  }
  if (role === "fortune") {
    // 일할 때는 수세미로 접시를 닦고, 테이블에 앉으면 수정 구슬 위로 손을 올립니다.
    return (
      <>
        <g className="ar-work-only">
          <g className="ar-scrub">
            <rect x={16} y={-42} width={8} height={22} rx={4} fill="#fff" stroke={OUTLINE} />
            <rect x={15} y={-26} width={10} height={9} rx={4} fill="#fcd34d" stroke="#d4a72c" />
            <ellipse cx={30} cy={-20} rx={11} ry={4.5} fill="#f8fafc" stroke={OUTLINE} />
            <ellipse cx={30} cy={-20} rx={5} ry={2} fill="#dbeafe" />
          </g>
        </g>
        <g className="ar-gather-only">
          <rect x={16} y={-42} width={8} height={18} rx={4} fill="#fff" stroke={OUTLINE} transform="rotate(-35 20 -42)" />
        </g>
      </>
    );
  }
  if (role === "server") {
    return (
      <g>
        <rect x={16} y={-58} width={8} height={20} rx={4} fill="#fff" stroke={OUTLINE} />
        <ellipse cx={22} cy={-60} rx={18} ry={5} fill="#cbd5e1" stroke={OUTLINE} />
        <path d="M12 -61 Q22 -78 32 -61 Z" fill="#e2e8f0" stroke={OUTLINE} />
        <circle cx={22} cy={-72} r={2} fill={accent} />
      </g>
    );
  }
  return (
    <g className="ar-type">
      <rect x={16} y={-42} width={8} height={22} rx={4} fill="#fff" stroke={OUTLINE} />
    </g>
  );
}

function MailBadge({ count }: { count: number }) {
  const label = count > 99 ? "99+" : String(count);
  const width = 20 + label.length * 7;
  return (
    <g aria-hidden="true" transform="translate(0 -152)">
      <rect x={-width / 2} y={-13} width={width} height={26} rx={13} fill="#ef4444" stroke="#fff" strokeWidth={2.5} />
      <text x={0} y={5} textAnchor="middle" fontSize={14} fontWeight={800} fill="#fff">
        {label}
      </text>
      <polygon points="-5,12 5,12 0,19" fill="#ef4444" />
    </g>
  );
}

function Robot({
  spec,
  gathered,
  badge,
  onSelect,
  actionLabel,
}: {
  spec: RobotSpec;
  gathered: boolean;
  badge?: number | null;
  onSelect?: () => void;
  actionLabel?: string;
}) {
  const { role, accent } = spec;
  // 요리 담당, 메일 담당, 점쟁이는 눌러서 각자 맡은 관리 화면을 엽니다.
  function handleKey(event: KeyboardEvent<SVGGElement>) {
    if (onSelect && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      onSelect();
    }
  }
  const newMail = badge != null && badge > 0 ? badge : 0;
  return (
    <g
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      aria-label={
        onSelect
          ? `${spec.title}${newMail > 0 ? `, 새 문의 메일 ${newMail}건` : ""}, ${actionLabel ?? "열기"}`
          : undefined
      }
      className={onSelect ? "cursor-pointer outline-none [&:focus-visible>ellipse]:opacity-40" : undefined}
      onClick={onSelect}
      onKeyDown={onSelect ? handleKey : undefined}
    >
      <ellipse cx={0} cy={0} rx={22} ry={7} fill="#1e293b" opacity={0.12} />
      <g className={role === "cashier" ? undefined : "ar-bob"}>
        <rect x={-11} y={-17} width={9} height={17} rx={4} fill="#e2e8f0" stroke={OUTLINE} />
        <rect x={2} y={-17} width={9} height={17} rx={4} fill="#e2e8f0" stroke={OUTLINE} />
        <g className={role === "fortune" ? undefined : "ar-wave"}>
          <rect x={-24} y={-42} width={8} height={22} rx={4} fill="#fff" stroke={OUTLINE} />
        </g>
        <rect x={-17} y={-48} width={34} height={33} rx={12} fill="#fff" stroke={OUTLINE} />
        <RobotRightHand role={role} accent={accent} />
        {role !== "chef" && role !== "fortune" && (
          <>
            <line x1={0} y1={-80} x2={0} y2={-89} stroke={OUTLINE} strokeWidth={2} />
            <circle cx={0} cy={-91} r={4} fill={accent} />
          </>
        )}
        <rect x={-23} y={-82} width={46} height={36} rx={15} fill="#fff" stroke={OUTLINE} />
        <circle cx={-24} cy={-64} r={4} fill={accent} />
        <circle cx={24} cy={-64} r={4} fill={accent} />
        <rect x={-17} y={-76} width={34} height={22} rx={9} fill="#2b3350" />
        {gathered ? (
          <>
            <path d="M-11 -64 q4 -6 8 0" fill="none" stroke="#67e8f9" strokeWidth={2.5} strokeLinecap="round" />
            <path d="M3 -64 q4 -6 8 0" fill="none" stroke="#67e8f9" strokeWidth={2.5} strokeLinecap="round" />
            <path d="M-4 -59 q4 3 8 0" fill="none" stroke="#f9a8d4" strokeWidth={2} strokeLinecap="round" />
          </>
        ) : (
          <>
            <rect x={-11} y={-69} width={7} height={7} rx={3.5} fill="#67e8f9" />
            <rect x={4} y={-69} width={7} height={7} rx={3.5} fill="#67e8f9" />
          </>
        )}
        <RobotAccessory role={role} accent={accent} />
      </g>
      <g transform="translate(0 -122)">
        <rect x={-34} y={-11} width={68} height={20} rx={10} fill="#fff" stroke={accent} strokeWidth={1.5} />
        <text x={0} y={3} textAnchor="middle" fontSize={11} fontWeight={700} fill="#334155">
          {gathered ? spec.title : spec.working}
        </text>
      </g>
      {newMail > 0 && <MailBadge count={newMail} />}
    </g>
  );
}

function Steam({ at }: { at: Point }) {
  return (
    <g className="ar-work-only" transform={`translate(${at[0]} ${at[1]})`}>
      {[-8, 0, 8].map((offset, index) => (
        <path
          key={offset}
          className="ar-steam"
          style={{ animationDelay: `${index * 0.6}s` }}
          d={`M${offset} 0 q-5 -8 0 -14 q5 -6 0 -14`}
          fill="none"
          stroke="#fff"
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0}
        />
      ))}
    </g>
  );
}

// 점쟁이가 앉는 테이블입니다. 로봇보다 나중에 그려 로봇의 다리와 몸 아래쪽을 가립니다.
// 대표님이 들어오면 수정 구슬과 카드가 테이블 위에 놓입니다.
function FortuneTable({ accent }: { accent: string }) {
  const { x, y, w, d, h } = FORTUNE_TABLE;
  const [ballX, ballY] = iso(x + w / 2, y + d / 2, h);
  return (
    <g>
      <IsoBox x={x} y={y} w={w} d={d} h={h} top="#ede9fe" left="#a78bfa" right="#c4b5fd" />
      <g className="ar-gather-only">
        {[-26, 18].map((offset, index) => (
          <rect
            key={offset}
            x={ballX + offset}
            y={ballY - 2}
            width={9}
            height={13}
            rx={1.5}
            fill="#4338ca"
            stroke="#fde68a"
            transform={`rotate(${index === 0 ? -20 : 20} ${ballX + offset + 4.5} ${ballY + 4.5})`}
          />
        ))}
        <path d={`M${ballX - 8} ${ballY + 2} L${ballX + 8} ${ballY + 2} L${ballX + 5} ${ballY - 4} L${ballX - 5} ${ballY - 4} Z`} fill="#a16207" stroke="#713f12" />
        <circle className="ar-glow" cx={ballX} cy={ballY - 14} r={16} fill={accent} />
        <circle cx={ballX} cy={ballY - 14} r={11} fill="#c7d2fe" stroke="#4f46e5" />
        <circle cx={ballX - 4} cy={ballY - 18} r={3} fill="#fff" opacity={0.8} />
      </g>
    </g>
  );
}

function Bubbles({ at }: { at: Point }) {
  return (
    <g className="ar-work-only" transform={`translate(${at[0]} ${at[1]})`}>
      {[[-14, 4], [-4, 7], [6, 5], [14, 6]].map(([cx, r], index) => (
        <circle
          key={cx}
          className="ar-bubble"
          style={{ animationDelay: `${index * 0.45}s` }}
          cx={cx}
          cy={0}
          r={r}
          fill="#e0f2fe"
          stroke="#93c5fd"
          opacity={0}
        />
      ))}
    </g>
  );
}

function Restaurant({ children }: { children: ReactNode }) {
  const back = iso(0, 0);
  const right = iso(10, 0);
  const front = iso(10, 10);
  const left = iso(0, 10);
  const lift = (point: Point): Point => [point[0], point[1] - WALL_HEIGHT];
  const doorBottom = [iso(0, 7.6), iso(0, 9.1)];
  const doorTop = doorBottom.map((point): Point => [point[0], point[1] - 96]);
  const windowFrame = [iso(1.4, 0, 50), iso(4.2, 0, 50), iso(4.2, 0, 120), iso(1.4, 0, 120)];
  const sign = [iso(5.6, 0, 70), iso(9, 0, 70), iso(9, 0, 112), iso(5.6, 0, 112)];
  const menuBoard = [iso(0, 4.9, 64), iso(0, 6.9, 64), iso(0, 6.9, 122), iso(0, 4.9, 122)];
  const [signX, signY] = iso(7.3, 0, 91);
  const [menuX, menuY] = iso(0, 5.9, 108);

  return (
    <>
      <defs>
        <linearGradient id="ar-floor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fbe7f0" />
          <stop offset="100%" stopColor="#e3dcfb" />
        </linearGradient>
        <linearGradient id="ar-left-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d8eefa" />
          <stop offset="100%" stopColor="#c6e2f5" />
        </linearGradient>
        <linearGradient id="ar-right-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e4f6ef" />
          <stop offset="100%" stopColor="#cdeee2" />
        </linearGradient>
        <linearGradient id="ar-light" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fff7d6" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
      </defs>

      <polygon points={points([back, left, lift(left), lift(back)])} fill="url(#ar-left-wall)" stroke={OUTLINE} />
      <polygon points={points([back, right, lift(right), lift(back)])} fill="url(#ar-right-wall)" stroke={OUTLINE} />
      <polygon points={points([back, right, front, left])} fill="url(#ar-floor)" stroke={OUTLINE} />
      {Array.from({ length: 9 }, (_, index) => index + 1).map((step) => (
        <g key={step} stroke="#fff" strokeOpacity={0.7}>
          <line x1={iso(step, 0)[0]} y1={iso(step, 0)[1]} x2={iso(step, 10)[0]} y2={iso(step, 10)[1]} />
          <line x1={iso(0, step)[0]} y1={iso(0, step)[1]} x2={iso(10, step)[0]} y2={iso(10, step)[1]} />
        </g>
      ))}

      <polygon points={points(windowFrame)} fill="#f0f9ff" stroke={OUTLINE} strokeWidth={2} />
      <line x1={iso(2.8, 0, 50)[0]} y1={iso(2.8, 0, 50)[1]} x2={iso(2.8, 0, 120)[0]} y2={iso(2.8, 0, 120)[1]} stroke={OUTLINE} strokeWidth={2} />
      <polygon points={points(sign)} fill="#fff" stroke="#f59e0b" strokeWidth={2} />
      <text x={0} y={5} textAnchor="middle" fontSize={14} fontWeight={800} fill="#b45309" transform={`matrix(1 0.5 0 1 ${signX} ${signY})`}>
        SAN 컴퍼니
      </text>
      <polygon points={points(menuBoard)} fill="#334155" stroke="#1e293b" strokeWidth={2} />
      <text x={0} y={4} textAnchor="middle" fontSize={12} fontWeight={800} fill="#fef3c7" transform={`matrix(1 -0.5 0 1 ${menuX} ${menuY})`}>
        MENU
      </text>
      <line
        x1={iso(0, 5.2, 98)[0]}
        y1={iso(0, 5.2, 98)[1]}
        x2={iso(0, 6.6, 98)[0]}
        y2={iso(0, 6.6, 98)[1]}
        stroke="#fef3c7"
        strokeOpacity={0.6}
        strokeWidth={2}
      />
      <text
        x={0}
        y={4}
        textAnchor="middle"
        fontSize={10}
        fontWeight={700}
        fill="#fef3c7"
        transform={`matrix(1 -0.5 0 1 ${iso(0, 5.9, 84)[0]} ${iso(0, 5.9, 84)[1]})`}
      >
        오늘도 힘내자
      </text>

      <polygon points={points([doorBottom[0], doorBottom[1], doorTop[1], doorTop[0]])} fill="url(#ar-light)" stroke={OUTLINE} strokeWidth={2} />
      <polygon className="ar-door" points={points([doorBottom[0], doorBottom[1], doorTop[1], doorTop[0]])} fill="#c08457" stroke="#8a5a36" strokeWidth={2} />
      <circle className="ar-door" cx={doorBottom[1][0] + 8} cy={doorBottom[1][1] - 46} r={3} fill="#fde68a" />

      <IsoBox x={0} y={0.2} w={1.2} d={1.2} h={112} top="#f8fafc" left="#e2e8f0" right="#f1f5f9" />
      <IsoBox x={0} y={1.6} w={1.4} d={3} h={44} top="#f1f5f9" left="#cbd5e1" right="#e2e8f0" />
      <ellipse cx={iso(0.7, 2.6, 44)[0]} cy={iso(0.7, 2.6, 44)[1]} rx={14} ry={6} fill="#475569" />
      <ellipse cx={iso(0.7, 3.8, 44)[0]} cy={iso(0.7, 3.8, 44)[1]} rx={14} ry={6} fill="#475569" />
      <path
        d={`M${iso(0.7, 2.6, 44)[0] - 11} ${iso(0.7, 2.6, 44)[1] - 2} v-14 a11 4 0 0 0 22 0 v14 Z`}
        fill="#ef5b4f"
        stroke="#b91c1c"
      />
      <ellipse cx={iso(0.7, 2.6, 58)[0]} cy={iso(0.7, 2.6, 58)[1]} rx={11} ry={4} fill="#fca5a5" stroke="#b91c1c" />
      <Steam at={iso(0.7, 2.6, 66)} />

      <IsoBox x={5.6} y={0} w={3} d={1.3} h={44} top="#f1f5f9" left="#cbd5e1" right="#e2e8f0" />
      <polygon points={points([iso(6.2, 0.2, 44), iso(7.8, 0.2, 44), iso(7.8, 1.1, 44), iso(6.2, 1.1, 44)])} fill="#bfdbfe" stroke="#60a5fa" />
      <line x1={iso(7, 0.2, 44)[0]} y1={iso(7, 0.2, 44)[1]} x2={iso(7, 0.2, 64)[0]} y2={iso(7, 0.2, 64)[1]} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
      {[0, 1, 2].map((index) => (
        <ellipse key={index} cx={iso(8.2, 0.6, 50 + index * 5)[0]} cy={iso(8.2, 0.6, 50 + index * 5)[1]} rx={9} ry={3.5} fill="#fff" stroke={OUTLINE} />
      ))}

      <Bubbles at={iso(7, 0.7, 52)} />

      <Plant at={iso(9.4, 0.6)} scale={0.9} />
      <Plant at={iso(0.6, 6.2)} scale={0.8} />

      <IsoBox x={4} y={5} w={1.6} d={1.6} h={34} top="#fde2e4" left="#f4b6c2" right="#f9cdd5" />
      <ellipse cx={iso(4.5, 5.5, 34)[0]} cy={iso(4.5, 5.5, 34)[1]} rx={10} ry={4} fill="#fff" stroke={OUTLINE} />
      <ellipse cx={iso(5.1, 6.1, 34)[0]} cy={iso(5.1, 6.1, 34)[1]} rx={10} ry={4} fill="#fff" stroke={OUTLINE} />
      <circle cx={iso(4.5, 5.5, 37)[0]} cy={iso(4.5, 5.5, 37)[1]} r={3} fill="#f59e0b" />
      <IsoBox x={6.1} y={5.4} w={0.8} d={0.8} h={20} top="#c7d2fe" left="#a5b4fc" right="#b4bffd" />
      <IsoBox x={4.4} y={3.9} w={0.8} d={0.8} h={20} top="#c7d2fe" left="#a5b4fc" right="#b4bffd" />

      {children}
    </>
  );
}

export function AgentRestaurant() {
  const router = useRouter();
  // 주소록에서 이름을 누르면 ?to=이메일 로 들어와 메일 쓰기를 바로 엽니다.
  const composeTo = useSearchParams().get("to") ?? "";
  const [gathered, setGathered] = useState(false);
  const [mailCount, setMailCount] = useState<number | null>(null);
  const [mailOpen, setMailOpen] = useState(composeTo !== "");
  const [mailError, setMailError] = useState<string | null>(null);
  const [latestMailAt, setLatestMailAt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const seenAt = readSeenAt();
    const query = seenAt ? `&since=${encodeURIComponent(seenAt)}` : "";
    adminFetch<InboxPage>(`/auth/mail/inbox?page=1${query}`)
      .then((response) => {
        if (!active) return;
        setMailCount(response.new_count);
        setLatestMailAt(response.items[0]?.created_at ?? null);
      })
      .catch((reason: unknown) => {
        if (active) setMailError(reason instanceof Error ? reason.message : "메일을 확인하지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setGathered(true), ENTER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const workers = ROBOTS.filter((robot) => robot.role !== "cashier");
  const cashier = ROBOTS.find((robot) => robot.role === "cashier");
  const fortune = ROBOTS.find((robot) => robot.role === "fortune");
  const [bubbleX, bubbleY] = [338, 212];

  // 메일 관리를 열면 지금까지 온 메일을 확인한 것으로 보고 숫자를 지웁니다.
  function openMail() {
    setMailOpen(true);
    setMailCount(0);
    if (latestMailAt) {
      try {
        localStorage.setItem(MAIL_SEEN_KEY, latestMailAt);
      } catch {
        // 저장할 수 없으면 다음 방문에 다시 숫자가 보입니다.
      }
    }
  }

  function renderRobot(spec: RobotSpec, index: number) {
    const [x, y] = gathered ? spec.gather_at : spec.work_at;
    const action =
      spec.role === "cashier"
        ? { onSelect: openMail, label: "메일 관리 열기" }
        : spec.role === "fortune"
          ? { onSelect: () => router.push(ADMIN_SAJU_PATH), label: "사주 관리 열기" }
          : spec.role === "chef"
            ? { onSelect: () => router.push(ADMIN_GAME_LAB_PATH), label: "게임 개발실 들어가기" }
            : null;
    return (
      <g
        key={spec.role}
        className="ar-move"
        style={{ transform: `translate(${x}px, ${y}px)`, transitionDelay: `${index * 0.15}s` }}
      >
        <g className={spec.role === "server" ? "ar-walk" : undefined}>
          <Robot
            spec={spec}
            gathered={gathered}
            badge={spec.role === "cashier" ? mailCount : null}
            onSelect={action?.onSelect}
            actionLabel={action?.label}
          />
        </g>
      </g>
    );
  }

  return (
    <section aria-label="AI 비서 식당" className="mx-auto w-full max-w-3xl py-6">
      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="bg-[#4f7fd6] px-6 py-4 text-center">
          <p className="text-xs font-medium tracking-widest text-white/80">관리자 모드</p>
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">AI 비서 식당</h1>
        </div>
        <svg
          viewBox="0 0 800 560"
          role="group"
          aria-label={
            gathered
              ? "식당에서 일하던 AI 비서 3명이 입구 앞에 모여 인사하고, 점쟁이는 테이블에 앉아 점 볼 준비를 하고 있습니다."
              : "AI 비서 4명이 식당에서 요리, 설거지, 서빙, 메일 정리를 하고 있습니다."
          }
          className="ar-scene block h-auto w-full bg-gradient-to-b from-[#eef2ff] to-[#fdf2f8]"
          data-gathered={gathered}
        >
          <style>{SCENE_STYLE}</style>
          <Restaurant>
            {workers.map(renderRobot)}
            {fortune && <FortuneTable accent={fortune.accent} />}
            {cashier && renderRobot(cashier, workers.length)}
            <IsoBox x={7.6} y={6.4} w={2} d={1.1} h={50} top="#fef3c7" left="#fcd34d" right="#fde68a" />
            <IsoBox x={8.9} y={6.6} w={0.6} d={0.5} h={12} base={50} top="#475569" left="#334155" right="#64748b" />
            <polygon
              points={points([iso(8.95, 6.6, 64), iso(9.45, 6.6, 64), iso(9.45, 6.6, 78), iso(8.95, 6.6, 78)])}
              fill="#34d399"
              stroke="#065f46"
            />
          </Restaurant>
          <g className="ar-gather-only" transform={`translate(${bubbleX} ${bubbleY})`}>
            <rect x={-104} y={-24} width={208} height={42} rx={21} fill="#fff" stroke="#4f7fd6" strokeWidth={2} />
            <polygon points="-20,17 0,17 -26,36" fill="#fff" stroke="#4f7fd6" strokeWidth={2} />
            <rect x={-22} y={14} width={24} height={4} fill="#fff" />
            <text x={0} y={2} textAnchor="middle" fontSize={16} fontWeight={800} fill="#1e3a8a">
              어서 오세요, 대표님!
            </text>
          </g>
        </svg>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
          <p role="status" className="text-sm text-muted-foreground">
            {gathered
              ? "대표님이 들어오셔서 비서들이 입구 앞에 모였고, 점쟁이는 테이블에서 점 볼 준비를 합니다."
              : "비서들이 식당에서 일하는 중입니다."}
            {mailCount != null && mailCount > 0 && ` 메일 담당이 새 문의 ${mailCount}건을 들고 있습니다.`}
            {" 메일 담당을 누르면 메일 관리가, 점쟁이를 누르면 사주 관리가, 요리 담당을 누르면 게임 개발실이 열립니다."}
            {mailError && ` (메일 확인 실패: ${mailError})`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setGathered((value) => !value)}>
              {gathered ? <Utensils aria-hidden="true" /> : <DoorOpen aria-hidden="true" />}
              {gathered ? "다시 일하러 보내기" : "식당에 들어가기"}
            </Button>
            <Button size="sm" asChild>
              <Link href={WORKSPACE_PATH}>
                <BriefcaseBusiness aria-hidden="true" />
                일하러 가기
              </Link>
            </Button>
          </div>
        </div>
      </div>
      {mailOpen && <MailManager initialTo={composeTo} onClose={() => setMailOpen(false)} />}
    </section>
  );
}
