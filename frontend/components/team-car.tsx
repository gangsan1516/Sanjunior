"use client";

import { useLayoutEffect, useRef } from "react";
import type { Point } from "@/components/agent-restaurant";
import { ROBOT_COLORS, type ColorKey } from "@/components/team-member";

// 건물 밖 주차장입니다. 배열 순서가 팀원의 seat_id(1~4)이고, 좌표는 주차한 차 바닥의 가운데입니다.
export const PARKING_SPOTS: Point[] = [[130, 1140], [460, 1140], [1140, 1140], [1470, 1140]];
// 하늘을 나는 자동차를 타는 팀원의 자리(seat_id)입니다.
const FLYING_CAR_SEAT = 3;
const ROAD_Y = 1248;
const DRIVE_MS = 3200;
const FLY_MS = 4200;

export const CAR_STYLE = `
.tw-hover { animation: tw-hover 2.4s ease-in-out infinite; }
.tw-flame { opacity: 0; transform-box: fill-box; transform-origin: 100% 50%; }
.tw-car[data-driving="true"] .tw-flame { opacity: 1; animation: tw-flame .18s linear infinite alternate; }
.tw-car[data-driving="true"] .tw-wheel { animation: tw-spin .5s linear infinite; }
.tw-wheel { transform-box: fill-box; transform-origin: 50% 50%; }
.tw-car .tw-ground { transition: opacity .5s; }
.tw-car[data-driving="true"] .tw-ground { opacity: 0; }
@keyframes tw-hover { 0%, 100% { transform: translateY(-4px); } 50% { transform: translateY(-10px); } }
@keyframes tw-flame { from { transform: scaleX(.7); } to { transform: scaleX(1.15); } }
@keyframes tw-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .tw-hover { animation: none; transform: translateY(-6px); }
}
`;

/** 팀원의 일반 자동차입니다. 색은 로봇 색을 따르고 오른쪽을 봅니다. */
function Sedan({ color }: { color: ColorKey }) {
  const { main, soft } = ROBOT_COLORS[color];
  return (
    <g>
      <ellipse cy={2} rx={84} ry={7} fill="#000" opacity={0.18} />
      <path
        d="M-82 -14 Q-85 -34 -66 -39 L-46 -43 L-26 -66 Q-21 -71 -12 -71 H20 Q29 -71 35 -65 L55 -43 L74 -37 Q85 -32 84 -14 Q84 -10 78 -10 H-76 Q-82 -10 -82 -14 Z"
        fill={main}
        stroke="#334155"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path d="M-35 -43 L-19 -62 H1 V-43 Z M9 -43 V-62 H20 Q25 -62 29 -58 L43 -43 Z" fill="#dff3ff" stroke="#334155" strokeWidth={2} strokeLinejoin="round" />
      <path d="M-70 -27 H72" stroke={soft} strokeWidth={3} strokeLinecap="round" />
      <path d="M5 -40 V-13 M12 -34 H22" stroke="#334155" strokeWidth={2} strokeLinecap="round" opacity={0.6} />
      <rect x={72} y={-32} width={10} height={9} rx={3} fill="#fef08a" stroke="#334155" strokeWidth={1.5} />
      <rect x={-82} y={-32} width={8} height={9} rx={3} fill="#ef4444" stroke="#334155" strokeWidth={1.5} />
      {[-48, 48].map((cx) => (
        <g key={cx} transform={`translate(${cx} -13)`}>
          <circle r={15} fill="#1e293b" />
          <g className="tw-wheel">
            <circle r={8} fill="#cbd5e1" />
            <path d="M-8 0 H8 M0 -8 V8" stroke="#64748b" strokeWidth={2} />
          </g>
        </g>
      ))}
    </g>
  );
}

/** 바퀴 없이 떠 있는 최고급 비행 자동차입니다. 오른쪽을 봅니다. */
function FlyingCar() {
  return (
    <g>
      <defs>
        <linearGradient id="tw-fly-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#cbd5e1" />
          <stop offset="1" stopColor="#64748b" />
        </linearGradient>
        <linearGradient id="tw-fly-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#67e8f9" />
          <stop offset="1" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id="tw-fly-flame" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#ecfeff" />
          <stop offset="0.4" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#6366f1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className="tw-ground">
        <ellipse cy={2} rx={82} ry={8} fill="#000" opacity={0.18} />
        <ellipse cy={0} rx={62} ry={6} fill="#22d3ee" opacity={0.45} />
      </g>
      <g className="tw-hover">
        <path className="tw-flame" d="M-88 -46 Q-130 -48 -178 -36 Q-130 -24 -88 -26 Z" fill="url(#tw-fly-flame)" />
        {[-50, 50].map((cx) => (
          <g key={cx}>
            <path d={`M${cx - 18} -14 H${cx + 18} L${cx + 10} 6 H${cx - 10} Z`} fill="#22d3ee" opacity={0.35} />
            <ellipse cx={cx} cy={-14} rx={22} ry={6} fill="#0f172a" />
            <ellipse cx={cx} cy={-13} rx={16} ry={3.5} fill="#67e8f9" />
          </g>
        ))}
        <path d="M-90 -40 L-104 -78 L-82 -78 L-54 -48 Z" fill="#d4a017" stroke="#334155" strokeWidth={2} strokeLinejoin="round" />
        <path
          d="M-94 -32 Q-92 -50 -58 -54 Q-30 -82 8 -81 Q42 -79 62 -55 Q98 -49 108 -32 Q94 -17 62 -16 H-66 Q-90 -17 -94 -32 Z"
          fill="url(#tw-fly-body)"
          stroke="#334155"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <path d="M-42 -54 Q-22 -74 6 -74 Q34 -73 50 -54 Z" fill="url(#tw-fly-glass)" stroke="#334155" strokeWidth={2} strokeLinejoin="round" />
        <path d="M-24 -58 Q-10 -69 6 -69" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
        <path d="M-88 -36 H60 Q82 -36 100 -31" fill="none" stroke="#d4a017" strokeWidth={4} strokeLinecap="round" />
        <path d="M-34 -28 L22 -28 L-10 -10 L-62 -10 Z" fill="#f8fafc" stroke="#334155" strokeWidth={2} strokeLinejoin="round" />
        <path d="M-58 -11 L-12 -11" stroke="#d4a017" strokeWidth={3} />
        <path d="M80 -44 L98 -37" stroke="#ecfeff" strokeWidth={5} strokeLinecap="round" />
        <rect x={-96} y={-42} width={8} height={14} rx={3} fill="#22d3ee" stroke="#334155" strokeWidth={1.5} />
      </g>
    </g>
  );
}

/** 주차장입니다. names는 자리마다 바닥에 적는 이름입니다. */
export function ParkingLot({ names }: { names: string[] }) {
  return (
    <g>
      {PARKING_SPOTS.map(([x, y], index) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <rect x={-115} y={-122} width={230} height={144} rx={6} fill="#8b95a5" />
          <path d="M-108 22 V-115 H108 V22" fill="none" stroke="#fff" strokeWidth={5} />
          <text y={-93} textAnchor="middle" fontSize={17} fontWeight={800} fill="#fff">{names[index]}</text>
        </g>
      ))}
    </g>
  );
}

/** 팀원의 차입니다. driving이면 길(비행 자동차는 하늘)에서 들어와 주차하고 onParked를 부릅니다. */
export function TeamCar({
  seatId,
  color,
  driving,
  onParked,
}: {
  seatId: number;
  color: ColorKey;
  driving: boolean;
  onParked: (seatId: number) => void;
}) {
  const ref = useRef<SVGGElement>(null);
  const index = (seatId - 1) % PARKING_SPOTS.length;
  const [x, y] = PARKING_SPOTS[index];
  // 왼쪽 자리는 오른쪽 끝에서, 오른쪽 자리는 왼쪽 끝에서 들어옵니다.
  const direction = index < 2 ? -1 : 1;
  const flying = seatId === FLYING_CAR_SEAT;

  useLayoutEffect(() => {
    const element = ref.current;
    if (!driving || !element) return;
    const at = (left: number, top: number, offset: number, easing = "linear") => ({
      transform: `translate(${left}px, ${top}px)`,
      offset,
      easing,
    });
    const start = direction > 0 ? -200 : 1800;
    const frames = flying
      ? [at(start, 330, 0), at(x - direction * 320, 760, 0.6, "ease-out"), at(x, 960, 0.8, "ease-in-out"), at(x, y, 1)]
      : [at(start, ROAD_Y, 0), at(x - direction * 130, ROAD_Y, 0.72, "ease-out"), at(x, y, 1)];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animation = element.animate(frames, { duration: still ? 0 : flying ? FLY_MS : DRIVE_MS });
    animation.onfinish = () => onParked(seatId);
    return () => {
      animation.onfinish = null;
    };
  }, [driving, flying, direction, x, y, seatId, onParked]);

  return (
    <g ref={ref} className="tw-car pointer-events-none" data-driving={driving} style={{ transform: `translate(${x}px, ${y}px)` }}>
      <g transform={`scale(${direction} 1)`}>{flying ? <g transform="scale(0.9)"><FlyingCar /></g> : <Sedan color={color} />}</g>
    </g>
  );
}
