import type { ReactNode } from "react";
import type { Point } from "@/components/agent-restaurant";
import { TeamRobot, type ColorKey } from "@/components/team-member";

// 위에서 내려다본 평면 사무실의 방과 가구입니다. 좌표는 모두 화면 좌표입니다.
export type OfficeTheme = { floor: string; line: string; wall: string; accent: string };

export const OFFICE_WIDTH = 470;
export const OFFICE_HEIGHT = 330;
export const DOOR_LENGTH = 76;

const EDGE = "#7c5a3a";
const WOOD = "#e9b872";
const WOOD_DARK = "#b9793a";
const BOOK_COLORS = ["#ef4444", "#3b82f6", "#f59e0b", "#10b981", "#8b5cf6", "#f8fafc"];

export function PottedPlant({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy={2} rx={17} ry={5} fill="#000" opacity={0.12} />
      {[[-11, -30, -35], [11, -30, 35], [-6, -40, -14], [6, -40, 14]].map(([cx, cy, rotate]) => (
        <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={7} ry={15} fill="#4fae7b" stroke="#2f855a" transform={`rotate(${rotate} ${cx} ${cy})`} />
      ))}
      <path d="M-12 -22 H12 L9 2 H-9 Z" fill="#f8fafc" stroke="#94a3b8" />
    </g>
  );
}

function Bookshelf({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={58} height={104} rx={3} fill={WOOD_DARK} stroke={EDGE} strokeWidth={2} />
      {[8, 40, 72].map((top, row) => (
        <g key={top}>
          <rect x={5} y={top} width={48} height={26} fill="#5b3a1e" />
          {Array.from({ length: 6 }, (_, index) => (
            <rect
              key={index}
              x={7 + index * 7.6}
              y={top + 4 + ((index + row) % 3) * 3}
              width={6}
              height={22 - ((index + row) % 3) * 3}
              fill={BOOK_COLORS[(index * 2 + row) % BOOK_COLORS.length]}
            />
          ))}
        </g>
      ))}
    </g>
  );
}

function OfficeChair({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-22} y={-48} width={44} height={44} rx={10} fill="#475569" stroke="#334155" strokeWidth={2} />
      <rect x={-15} y={-41} width={30} height={24} rx={6} fill="#64748b" />
    </g>
  );
}

/** 책상입니다. (x, y)는 책상 뒤쪽 모서리의 가운데이고, 앉은 로봇의 위치와 같습니다. */
function Desk({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <OfficeChair x={0} y={0} />
      <rect x={-70} y={-4} width={140} height={30} rx={4} fill={WOOD} stroke={EDGE} strokeWidth={2} />
      <rect x={-66} y={26} width={132} height={20} fill={WOOD_DARK} stroke={EDGE} strokeWidth={2} />
      <rect x={-50} y={-2} width={10} height={10} fill="#334155" />
      <rect x={-67} y={-36} width={42} height={34} rx={3} fill="#1e293b" />
      <rect x={-63} y={-32} width={34} height={25} fill="#38bdf8" />
      <path d="M-59 -25 H-41 M-59 -19 H-35 M-59 -13 H-46" stroke="#e0f2fe" strokeWidth={2} />
      <rect x={-20} y={8} width={34} height={9} rx={2} fill="#cbd5e1" />
      <rect x={40} y={2} width={18} height={14} fill="#fff" stroke="#94a3b8" transform="rotate(8 49 9)" />
    </g>
  );
}

/** 사무실마다 한 명씩 있는 비서입니다. 책상 앞에 명패가 있고, onOpen이 있으면(내 비서이면) 눌러서 메일을 볼 수 있습니다. */
function Secretary({ x, y, color, accent, onOpen }: { x: number; y: number; color: ColorKey; accent: string; onOpen?: () => void }) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
      aria-label={onOpen ? "내 비서. 누르면 내 메일 보고 쓰기" : undefined}
      className={onOpen ? "group cursor-pointer outline-none" : undefined}
      onClick={onOpen}
      onKeyDown={
        onOpen &&
        ((event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          onOpen();
        })
      }
    >
      {onOpen && <rect x={-70} y={-92} width={140} height={138} fill="transparent" />}
      <g className="tw-nod">
        <g transform="translate(0 12)">
          <TeamRobot color={color} accessory="glasses" working />
          <path d="M0 -44 L-9 -49 V-39 Z M0 -44 L9 -49 V-39 Z" fill={accent} />
        </g>
      </g>
      <rect x={-26} y={27} width={52} height={18} rx={3} fill="#fff" stroke={accent} strokeWidth={1.5} />
      <text y={41} textAnchor="middle" fontSize={14} fontWeight={800} fill={accent}>비서</text>
      {onOpen && (
        <g transform="translate(46 -46)">
          <circle r={18} fill="#fff" stroke={accent} strokeWidth={2.5} className="group-hover:fill-amber-100 group-focus-visible:fill-blue-200" />
          <path d="M-9 -6 H9 V7 H-9 Z M-9 -6 L0 2 L9 -6" fill="none" stroke={accent} strokeWidth={2} strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

/** 회의실 벽에 걸린 화이트보드입니다. (x, y)는 왼쪽 위 모서리이고, 누르면 팀 채팅이 열립니다. */
export function Whiteboard({ x, y, meeting, onOpen }: { x: number; y: number; meeting: boolean; onOpen: () => void }) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      role="button"
      tabIndex={0}
      aria-label="회의실 화이트보드. 누르면 팀 채팅 열기"
      className="group cursor-pointer outline-none"
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onOpen();
      }}
    >
      <rect x={3} y={5} width={100} height={66} rx={5} fill="#000" opacity={0.18} />
      <rect
        width={100}
        height={66}
        rx={5}
        fill="#fff"
        stroke="#94a3b8"
        strokeWidth={4}
        className="group-hover:fill-amber-50 group-focus-visible:fill-blue-200"
      />
      <text x={50} y={26} textAnchor="middle" fontSize={18} fontWeight={800} fill={meeting ? "#dc2626" : "#1e3a5f"}>
        {meeting ? "회의 중" : "오늘의 회의"}
      </text>
      <path d="M14 33 H86" stroke="#f59e0b" strokeWidth={2.5} strokeLinecap="round" />
      <path d="M16 42 H34 V54 H25 L20 59 V54 H16 Z" fill="#dbeafe" stroke="#2563eb" strokeWidth={1.5} strokeLinejoin="round" />
      <text x={62} y={54} textAnchor="middle" fontSize={15} fontWeight={700} fill="#2563eb">팀 채팅</text>
      <rect x={30} y={64} width={40} height={6} rx={2} fill="#cbd5e1" stroke="#94a3b8" />
      <path d="M36 65 H46" stroke="#dc2626" strokeWidth={3} strokeLinecap="round" />
      <path d="M52 65 H62" stroke="#2563eb" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

export function Sofa({ x, y, color, shade }: { x: number; y: number; color: string; shade: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={shade} strokeWidth={2}>
      <rect width={130} height={30} rx={8} fill={shade} />
      <rect x={10} y={18} width={54} height={26} rx={5} fill={color} />
      <rect x={66} y={18} width={54} height={26} rx={5} fill={color} />
      <rect y={12} width={14} height={36} rx={6} fill={shade} />
      <rect x={116} y={12} width={14} height={36} rx={6} fill={shade} />
    </g>
  );
}

function WallWindow({ x }: { x: number }) {
  return (
    <g>
      <rect x={x} y={14} width={70} height={36} fill="#bae6fd" stroke="#fff" strokeWidth={4} />
      <path d={`M${x + 35} 14 V50`} stroke="#fff" strokeWidth={4} />
      <path d={`M${x + 10} 42 L${x + 26} 20 M${x + 46} 42 L${x + 58} 24`} stroke="#fff" strokeWidth={3} opacity={0.7} />
    </g>
  );
}

/** 벽으로 둘러싸인 방 하나입니다. 위쪽 띠가 벽이고 나머지가 바닥입니다. */
export function Room({
  at: [x, y],
  width,
  height,
  wall,
  theme,
  children,
}: {
  at: Point;
  width: number;
  height: number;
  wall: number;
  theme: OfficeTheme;
  children: ReactNode;
}) {
  const columns = Math.floor((width - 1) / 30);
  const rows = Math.floor((height - wall - 1) / 30);
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={6} y={10} width={width} height={height} fill="#000" opacity={0.12} />
      <rect width={width} height={height} fill={theme.floor} />
      <g stroke={theme.line}>
        {Array.from({ length: columns }, (_, index) => (index + 1) * 30).map((at) => <line key={at} x1={at} y1={wall} x2={at} y2={height} />)}
        {Array.from({ length: rows }, (_, index) => wall + (index + 1) * 30).map((at) => <line key={at} x1={0} y1={at} x2={width} y2={at} />)}
      </g>
      <rect width={width} height={wall} fill={theme.wall} />
      <rect y={wall - 5} width={width} height={5} fill={theme.accent} opacity={0.35} />
      {children}
      <rect width={width} height={height} fill="none" stroke={EDGE} strokeWidth={14} />
      <rect width={width} height={height} fill="none" stroke="#fdf0d5" strokeWidth={8} />
    </g>
  );
}

/** 문입니다. at은 문의 가운데이고, open이면 문짝이 경첩을 축으로 돌아 열립니다. */
export function Door({ at: [x, y], vertical, open }: { at: Point; vertical: boolean; open: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) ${vertical ? "" : "rotate(-90)"}`}>
      <rect x={-8} y={-DOOR_LENGTH / 2} width={16} height={DOOR_LENGTH} fill="#f2d3a2" />
      <g className="tw-door" data-open={open}>
        <rect x={-6} y={-DOOR_LENGTH / 2} width={12} height={DOOR_LENGTH} rx={3} fill="#c08457" stroke="#7c4a21" strokeWidth={2} />
        <circle cy={DOOR_LENGTH / 2 - 12} r={3.5} fill="#fde68a" />
      </g>
    </g>
  );
}

/** 건물 밖입니다. 출근하기 전의 로봇들이 주차장 옆에 서 있습니다. top은 건물 아래쪽 끝입니다. */
export function Outside({ width, top, height, gateOpen }: { width: number; top: number; height: number; gateOpen: boolean }) {
  return (
    <g>
      <rect y={top} width={width} height={height} fill="#bfe3a0" />
      <rect y={top} width={width} height={14} fill="#000" opacity={0.12} />
      <rect x={715} y={top} width={170} height={height} fill="#e7e0d3" />
      <rect y={top + 202} width={width} height={38} fill="#e7e0d3" />
      <path d={`M715 ${top + 45} H885 M715 ${top + 100} H885 M715 ${top + 155} H885 M0 ${top + 240} H${width}`} stroke="#cfc5b3" strokeWidth={3} />
      <rect y={top + 242} width={width} height={62} fill="#64748b" />
      <path d={`M0 ${top + 273} H${width}`} stroke="#fde68a" strokeWidth={4} strokeDasharray="34 24" />
      {[-1, 1].map((side) => (
        <rect
          key={side}
          x={side < 0 ? 712 : 800}
          y={top - 14}
          width={88}
          height={14}
          rx={2}
          fill="#bae6fd"
          stroke="#0f766e"
          strokeWidth={3}
          className="tw-gate"
          data-open={gateOpen}
          data-side={side < 0 ? "left" : "right"}
        />
      ))}
    </g>
  );
}

/** 사무실 안에서 책상에 앉은 로봇의 위치입니다. mirrored는 오른쪽에 있는 사무실입니다. */
export function deskSeat([x, y]: Point, mirrored: boolean): Point {
  return [x + (mirrored ? OFFICE_WIDTH - 180 : 180), y + 212];
}

/** 팀원 한 명의 사무실입니다. */
export function Office({
  at,
  name,
  theme,
  mirrored,
  secretaryColor,
  onOpenMail,
}: {
  at: Point;
  name: string;
  theme: OfficeTheme;
  mirrored: boolean;
  secretaryColor: ColorKey;
  onOpenMail?: () => void;
}) {
  // 왼쪽 사무실 기준 위치를 오른쪽 사무실에서는 좌우로 뒤집습니다.
  const place = (x: number, width = 0) => (mirrored ? OFFICE_WIDTH - x - width : x);
  return (
    <Room at={at} width={OFFICE_WIDTH} height={OFFICE_HEIGHT} wall={66} theme={theme}>
      <WallWindow x={22} />
      <WallWindow x={OFFICE_WIDTH - 92} />
      <rect x={115} y={13} width={240} height={38} rx={5} fill="#fff" stroke={theme.accent} strokeWidth={3} />
      <text x={235} y={39} textAnchor="middle" fontSize={Math.min(22, 230 / name.length)} fontWeight={800} fill={theme.accent}>
        {name}
      </text>
      <Bookshelf x={place(16, 58)} y={84} />
      <Desk x={place(180)} y={212} />
      <Desk x={place(345)} y={176} />
      <Secretary x={place(345)} y={176} color={secretaryColor} accent={theme.accent} onOpen={onOpenMail} />
      <PottedPlant x={place(438)} y={122} />
      <PottedPlant x={place(40)} y={306} />
      <Sofa x={place(210, 130)} y={272} color={theme.line} shade={theme.accent} />
      <rect x={place(80, 86)} y={284} width={86} height={26} rx={5} fill={WOOD} stroke={EDGE} strokeWidth={2} />
      <circle cx={place(108)} cy={296} r={6} fill="#fff" stroke="#94a3b8" />
      <rect x={place(126, 26)} y={290} width={26} height={13} fill="#fff" stroke="#94a3b8" />
    </Room>
  );
}
