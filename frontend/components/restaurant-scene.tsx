import type { ReactNode } from "react";
import { OUTLINE } from "@/components/restaurant-robot";

export type Point = [number, number];

// 아이소메트릭 파인다이닝 장면입니다. 바닥 격자 (0~20, 0~16)를 화면 좌표로 바꿉니다.
export const SCENE_WIDTH = 1380;
export const SCENE_HEIGHT = 910;
const ORIGIN_X = 620;
const ORIGIN_Y = 220;
const CELL = 36;
const HALL_WIDTH = 20;
const HALL_DEPTH = 16;
const WALL_HEIGHT = 180;
const GOLD = "#d4a94e";

export function iso(x: number, y: number, lift = 0): Point {
  return [ORIGIN_X + (x - y) * CELL, ORIGIN_Y + ((x + y) * CELL) / 2 - lift];
}

function points(list: Point[]): string {
  return list.map(([x, y]) => `${x},${y}`).join(" ");
}

function place([x, y]: Point): string {
  return `translate(${x} ${y})`;
}

// 바닥 위의 상자(가구)입니다. 보이는 윗면, 앞왼쪽 면, 앞오른쪽 면만 칠합니다.
export function IsoBox({
  x, y, w, d, h, base = 0, top, left, right,
}: {
  x: number; y: number; w: number; d: number; h: number; base?: number; top: string; left: string; right: string;
}) {
  const [back, rightTop, front, leftTop] = [iso(x, y, base + h), iso(x + w, y, base + h), iso(x + w, y + d, base + h), iso(x, y + d, base + h)];
  const [rightBottom, frontBottom, leftBottom] = [iso(x + w, y, base), iso(x + w, y + d, base), iso(x, y + d, base)];
  return (
    <g stroke={OUTLINE} strokeWidth={1} strokeLinejoin="round">
      <polygon points={points([leftTop, front, frontBottom, leftBottom])} fill={left} />
      <polygon points={points([front, rightTop, rightBottom, frontBottom])} fill={right} />
      <polygon points={points([back, rightTop, front, leftTop])} fill={top} />
    </g>
  );
}

function Floor({ x, y, w, d, fill, stroke = "none" }: { x: number; y: number; w: number; d: number; fill: string; stroke?: string }) {
  return <polygon points={points([iso(x, y), iso(x + w, y), iso(x + w, y + d), iso(x, y + d)])} fill={fill} stroke={stroke} strokeWidth={3} />;
}

// 뒤쪽 두 벽에 붙는 판입니다. side가 right면 y=0 벽, left면 x=0 벽입니다.
function WallPanel({ side, from, to, low, high, fill, stroke = GOLD }: { side: "left" | "right"; from: number; to: number; low: number; high: number; fill: string; stroke?: string }) {
  const at = (along: number, lift: number) => (side === "right" ? iso(along, 0, lift) : iso(0, along, lift));
  return <polygon points={points([at(from, low), at(to, low), at(to, high), at(from, high)])} fill={fill} stroke={stroke} strokeWidth={2} />;
}

function WallText({ side, along, lift, size, fill, children }: { side: "left" | "right"; along: number; lift: number; size: number; fill: string; children: string }) {
  const [x, y] = side === "right" ? iso(along, 0, lift) : iso(0, along, lift);
  return (
    <text textAnchor="middle" fontSize={size} fontWeight={800} fill={fill} transform={`matrix(1 ${side === "right" ? 0.5 : -0.5} 0 1 ${x} ${y})`}>
      {children}
    </text>
  );
}

function Plant({ x, y }: { x: number; y: number }) {
  return (
    <g transform={place(iso(x, y))}>
      <ellipse rx={18} ry={7} fill="#000" opacity={0.15} />
      <path d="M-13 -26 H13 L10 0 H-10 Z" fill="#334155" stroke={GOLD} />
      {[[-13, -50, -20], [0, -62, 0], [13, -50, 20], [-7, -43, -35], [8, -43, 35]].map(([cx, cy, rotate]) => (
        <ellipse key={cx} cx={cx} cy={cy} rx={8} ry={18} fill="#4ca877" stroke="#2f7a55" transform={`rotate(${rotate} ${cx} ${cy})`} />
      ))}
    </g>
  );
}

export function Room() {
  return (
    <>
      <defs>
        <linearGradient id="fd-floor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fbf6ec" />
          <stop offset="100%" stopColor="#eadfca" />
        </linearGradient>
        <linearGradient id="fd-wall-left" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#24425a" />
          <stop offset="100%" stopColor="#315a74" />
        </linearGradient>
        <linearGradient id="fd-wall-right" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2b4d66" />
          <stop offset="100%" stopColor="#3b6a86" />
        </linearGradient>
        <linearGradient id="fd-light" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fff7d6" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
        <radialGradient id="fd-glow">
          <stop offset="0%" stopColor="#fff3c4" stopOpacity={0.9} />
          <stop offset="100%" stopColor="#fff3c4" stopOpacity={0} />
        </radialGradient>
      </defs>

      <WallPanel side="left" from={0} to={HALL_DEPTH} low={0} high={WALL_HEIGHT} fill="url(#fd-wall-left)" />
      <WallPanel side="right" from={0} to={HALL_WIDTH} low={0} high={WALL_HEIGHT} fill="url(#fd-wall-right)" />
      <Floor x={0} y={0} w={HALL_WIDTH} d={HALL_DEPTH} fill="url(#fd-floor)" stroke={GOLD} />
      <g stroke="#cdbb97" strokeOpacity={0.5}>
        {Array.from({ length: 9 }, (_, index) => (index + 1) * 2).map((step) => (
          <line key={`x${step}`} x1={iso(step, 0)[0]} y1={iso(step, 0)[1]} x2={iso(step, HALL_DEPTH)[0]} y2={iso(step, HALL_DEPTH)[1]} />
        ))}
        {Array.from({ length: 7 }, (_, index) => (index + 1) * 2).map((step) => (
          <line key={`y${step}`} x1={iso(0, step)[0]} y1={iso(0, step)[1]} x2={iso(HALL_WIDTH, step)[0]} y2={iso(HALL_WIDTH, step)[1]} />
        ))}
      </g>

      {/* 주방, 무대, 대표실 바닥과 레드카펫 */}
      <Floor x={0} y={0} w={8.6} d={4.6} fill="#dbe4ec" />
      <Floor x={9.1} y={0.3} w={4.4} d={4} fill="#8b5e3c" stroke={GOLD} />
      <Floor x={14.2} y={0} w={5.8} d={5.6} fill="#c9a77c" />
      <Floor x={15.2} y={1.2} w={4.2} d={3.6} fill="#1e3a5f" stroke={GOLD} />
      <Floor x={0} y={13.2} w={17.4} d={1.8} fill="#a32638" stroke={GOLD} />
      <Floor x={15.8} y={5.6} w={1.6} d={8.2} fill="#a32638" />

      {/* 왼쪽 벽: 와인 진열장, 창문, 정문 */}
      <WallPanel side="left" from={5} to={9.4} low={62} high={150} fill="#4a2c1a" />
      {[70, 98, 126].map((lift) => (
        <g key={lift}>
          <line x1={iso(0, 5, lift - 4)[0]} y1={iso(0, 5, lift - 4)[1]} x2={iso(0, 9.4, lift - 4)[0]} y2={iso(0, 9.4, lift - 4)[1]} stroke={GOLD} strokeWidth={2} />
          {Array.from({ length: 10 }, (_, index) => 5.35 + index * 0.41).map((along, index) => (
            <g key={along} transform={place(iso(0, along, lift))}>
              <rect x={-3} y={-13} width={6} height={12} rx={1.5} fill={["#7f1d1d", "#166534", "#b45309"][(index + lift) % 3]} />
              <rect x={-1.2} y={-19} width={2.4} height={7} fill="#e7d9b8" />
            </g>
          ))}
        </g>
      ))}
      <WallPanel side="left" from={10.2} to={12} low={62} high={150} fill="#a5d8f3" />
      <WallPanel side="left" from={13.1} to={15.1} low={0} high={118} fill="url(#fd-light)" />
      <WallText side="left" along={14.1} lift={132} size={15} fill="#fde68a">
        ENTRANCE
      </WallText>

      {/* 오른쪽 벽: 주방 후드, 간판, 대표실 */}
      <WallPanel side="right" from={2.2} to={6.6} low={112} high={150} fill="#cbd5e1" />
      <WallPanel side="right" from={9.2} to={13.4} low={92} high={152} fill="#132a3e" />
      <WallText side="right" along={11.3} lift={116} size={18} fill="#fde68a">
        SAN 파인다이닝
      </WallText>
      <WallPanel side="right" from={14.8} to={17.2} low={70} high={150} fill="#a5d8f3" />
      <WallPanel side="right" from={17.8} to={19.6} low={104} high={146} fill="#132a3e" />
      <WallText side="right" along={18.7} lift={120} size={19} fill="#fde68a">
        대표실
      </WallText>
    </>
  );
}

export function KitchenBack() {
  return (
    <>
      <IsoBox x={0.2} y={0.2} w={1.4} d={1.2} h={118} top="#f8fafc" left="#cbd5e1" right="#e2e8f0" />
      <IsoBox x={1.8} y={0.1} w={6.6} d={1.1} h={44} top="#f1f5f9" left="#94a3b8" right="#cbd5e1" />
      {[2.7, 4.1].map((x, index) => (
        <g key={x} transform={place(iso(x, 0.65, 44))}>
          <ellipse rx={15} ry={6} fill="#475569" />
          <path d="M-12 -3 V-18 A12 4.5 0 0 1 12 -18 V-3 A12 4.5 0 0 1 -12 -3 Z" fill={index === 0 ? "#ef5b4f" : "#64748b"} stroke="#334155" />
          {[-6, 4].map((offset, order) => (
            <path key={offset} className="ar-steam" style={{ animationDelay: `${order * 0.8 + index * 0.4}s` }} d={`M${offset} -26 q-5 -8 0 -14 q5 -6 0 -14`} fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0} />
          ))}
        </g>
      ))}
      <g transform={place(iso(7.5, 0.65, 44))}>
        <ellipse rx={20} ry={8} fill="#7dd3fc" stroke="#64748b" />
        {[-9, 2, 10].map((cx, index) => (
          <circle key={cx} className="ar-steam" style={{ animationDelay: `${index * 0.6}s` }} cx={cx} cy={-4} r={4} fill="#e0f2fe" stroke="#93c5fd" opacity={0} />
        ))}
      </g>
    </>
  );
}

// 완성된 요리를 내놓는 주방 앞 선반입니다.
export function KitchenPass() {
  return (
    <>
      <IsoBox x={2} y={3.6} w={6.4} d={0.9} h={38} top="#fdf6e6" left="#24425a" right="#315a74" />
      {[2.9, 4.3, 5.7, 7.1].map((x, index) => (
        <g key={x} transform={place(iso(x, 4.05, 38))}>
          <ellipse rx={13} ry={5.5} fill="#fff" stroke={OUTLINE} />
          <ellipse cy={-2} rx={6} ry={3} fill={["#f97316", "#84cc16", "#ef4444", "#facc15"][index]} />
        </g>
      ))}
    </>
  );
}

export function Bar() {
  return (
    <>
      <IsoBox x={1.9} y={5} w={0.9} d={4.4} h={44} top="#6b4226" left="#4a2c1a" right="#5a3620" />
      {[5.7, 7.1, 8.6].map((y) => (
        <g key={y} transform={place(iso(2.35, y, 44))} stroke="#e2e8f0">
          <path d="M-5 -17 H5 Q5 -8 0 -8 Q-5 -8 -5 -17 Z" fill="#9f1239" />
          <path d="M0 -8 V-1 M-4 0 H4" strokeWidth={1.5} />
        </g>
      ))}
    </>
  );
}

export function Piano() {
  const [x, y] = iso(11.6, 2.9);
  return (
    <g transform={`translate(${x} ${y})`} stroke="#0f172a" strokeLinejoin="round">
      <path d="M-44 -8 V-32 M44 -6 V-32 M4 22 V-10" strokeWidth={5} />
      <path d="M-62 -40 L-14 -64 Q30 -60 66 -34 Q58 -14 30 -14 L4 -7 Z" fill="#1e293b" />
      <path d="M-62 -40 L4 -7 V7 L-62 -26 Z" fill="#0f172a" />
      <path d="M4 -7 L30 -14 Q58 -14 66 -34 V-21 Q58 0 30 0 L4 7 Z" fill="#111c30" />
      <path d="M-54 -44 L-16 -63 L-9 -59 L-47 -40 Z" fill="#f8fafc" />
      <path d="M-14 -64 Q30 -60 66 -34 L60 -70 Q26 -88 -10 -82 Z" fill="#334155" opacity={0.92} />
    </g>
  );
}

export function DiningTable({ x, y }: { x: number; y: number }) {
  return (
    <g transform={place(iso(x, y))}>
      <ellipse cy={3} rx={50} ry={24} fill="#000" opacity={0.1} />
      <path d="M-46 -34 L-40 2 A40 18 0 0 0 40 2 L46 -34 Z" fill="#f1ece1" stroke="#cbbfa5" />
      <path d="M-24 -18 L-22 14 M0 -13 V19 M24 -18 L22 14" stroke="#d8cdb6" strokeWidth={2} />
      <ellipse cy={-34} rx={46} ry={21} fill="#fffdf8" stroke="#cbbfa5" />
      {[-24, 24].map((offset, index) => (
        <g key={offset} transform={`translate(${offset} -36)`}>
          <ellipse rx={14} ry={6} fill="#fff" stroke={OUTLINE} />
          <ellipse cy={-1} rx={7} ry={3} fill={index === 0 ? "#f59e0b" : "#84cc16"} />
        </g>
      ))}
      <rect x={-2.5} y={-46} width={5} height={16} rx={1} fill="#fef3c7" stroke={GOLD} />
      <circle className="ar-glow" cy={-51} r={8} fill="#fde68a" />
      <path d="M0 -56 Q4 -50 0 -46 Q-4 -50 0 -56 Z" fill="#f97316" />
    </g>
  );
}

export function Chair() {
  return <path d="M-25 -14 V-56 Q-25 -68 -13 -68 H13 Q25 -68 25 -56 V-14 Z" fill="#7a1f2e" stroke={GOLD} strokeWidth={2} />;
}

export function FortuneTable() {
  const [x, y] = iso(18.8, 8.9, 32);
  return (
    <>
      <IsoBox x={18.1} y={8.4} w={1.4} d={1} h={32} top="#ede9fe" left="#7c3aed" right="#a78bfa" />
      <g transform={`translate(${x} ${y})`}>
        <path d="M-8 2 H8 L5 -4 H-5 Z" fill="#a16207" />
        <circle className="ar-glow" cy={-14} r={17} fill="#818cf8" />
        <circle cy={-14} r={11} fill="#c7d2fe" stroke="#4f46e5" />
        <circle cx={-4} cy={-18} r={3} fill="#fff" />
      </g>
    </>
  );
}

export function MailDesk() {
  return (
    <>
      <IsoBox x={17.9} y={12.3} w={1.9} d={1} h={42} top="#fdf6e6" left="#24425a" right="#315a74" />
      <g transform={place(iso(18.4, 12.8, 42))} stroke="#92400e" strokeLinejoin="round">
        <path d="M-13 -13 H13 V4 H-13 Z" fill="#fef3c7" />
        <path d="M-13 -13 L0 -3 L13 -13" fill="none" strokeWidth={1.5} />
      </g>
    </>
  );
}

export function HostDesk() {
  return <IsoBox x={1.4} y={11.9} w={0.9} d={0.6} h={46} top="#fdf6e6" left="#4a2c1a" right="#6b4226" />;
}

export function OfficeBack() {
  return (
    <>
      <IsoBox x={18} y={0.1} w={1.8} d={0.7} h={92} top="#8b5e3c" left="#5a3620" right="#6b4226" />
      <polygon points={points([iso(14.2, 0), iso(14.2, 5.6), iso(14.2, 5.6, 104), iso(14.2, 0, 104)])} fill="#bae6fd" fillOpacity={0.24} stroke={GOLD} strokeWidth={3} />
      <g transform={place(iso(17.6, 1.7))}>
        <path d="M-29 -14 V-78 Q-29 -92 -15 -92 H15 Q29 -92 29 -78 V-14 Z" fill="#111827" stroke={GOLD} strokeWidth={2.5} />
      </g>
    </>
  );
}

// 대표님보다 나중에 그려, 책상 뒤에 앉아 있는 것처럼 보이게 합니다.
export function OfficeFront() {
  return (
    <>
      <IsoBox x={16.5} y={2.8} w={2.6} d={1} h={36} top="#8b5e3c" left="#4a2c1a" right="#6b4226" />
      <g transform={place(iso(18.5, 3.2, 36))}>
        <path d="M-16 -2 L2 7 V-15 L-16 -24 Z" fill="#1e293b" stroke="#475569" />
      </g>
      <g transform={place(iso(17.1, 3.4, 36))}>
        <path d="M-15 0 L0 -7 L15 0 L0 7 Z" fill="#fff" stroke={OUTLINE} />
      </g>
    </>
  );
}

export function OfficeGlass() {
  return (
    <>
      {[[14.2, 15.8], [17.4, 20]].map(([from, to]) => (
        <polygon key={from} points={points([iso(from, 5.6), iso(to, 5.6), iso(to, 5.6, 104), iso(from, 5.6, 104)])} fill="#bae6fd" fillOpacity={0.2} stroke={GOLD} strokeWidth={3} />
      ))}
    </>
  );
}

function Chandelier({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle className="ar-glow" cy={8} r={64} fill="url(#fd-glow)" />
      <line y1={-y} y2={-10} stroke={GOLD} strokeWidth={2} />
      <path d="M-34 -4 Q0 22 34 -4 M-20 -8 Q0 8 20 -8" fill="none" stroke={GOLD} strokeWidth={3} />
      {[-34, -17, 0, 17, 34].map((cx) => (
        <circle key={cx} cx={cx} cy={cx === 0 ? 8 : Math.abs(cx) === 17 ? 5 : -7} r={5} fill="#fff7d6" stroke={GOLD} />
      ))}
    </g>
  );
}

export function Chandeliers() {
  return (
    <>
      <Chandelier x={250} y={120} />
      <Chandelier x={620} y={70} />
      <Chandelier x={1010} y={110} />
    </>
  );
}

export function Plants() {
  return (
    <>
      <Plant x={19.2} y={6.6} />
      <Plant x={19.2} y={15.2} />
    </>
  );
}

export function EntrancePlant() {
  return <Plant x={0.7} y={11} />;
}

export function Bubble({ at, children }: { at: Point; children: ReactNode }) {
  return (
    <g transform={place(at)}>
      <rect x={-112} y={-24} width={224} height={42} rx={21} fill="#fff" stroke={GOLD} strokeWidth={2.5} />
      <polygon points="-10,17 10,17 0,31" fill="#fff" stroke={GOLD} strokeWidth={2.5} />
      <rect x={-9} y={13} width={18} height={5} fill="#fff" />
      <text y={3} textAnchor="middle" fontSize={17} fontWeight={800} fill="#1e3a5f">
        {children}
      </text>
    </g>
  );
}
