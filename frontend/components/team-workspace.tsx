"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Link from "next/link";
import { BriefcaseBusiness, DoorOpen, KeyRound, ShieldCheck, Users } from "lucide-react";
import { OUTLINE, SCENE_STYLE, type Point } from "@/components/agent-restaurant";
import { adminFetch } from "@/components/mail-manager";
import { CAR_STYLE, PARKING_SPOTS, ParkingLot, TeamCar } from "@/components/team-car";
import { TeamChat } from "@/components/team-chat";
import { TeamMail } from "@/components/team-mail";
import {
  ROBOT_COLORS,
  ROLES,
  TeamProfileEditor,
  TeamRobot,
  type ColorKey,
  type TeamProfile,
  type TeamProfileList,
} from "@/components/team-member";
import {
  deskSeat,
  Door,
  Office,
  OFFICE_HEIGHT,
  OFFICE_WIDTH,
  Outside,
  PottedPlant,
  Room,
  Sofa,
  Whiteboard,
  type OfficeTheme,
} from "@/components/team-office";
import { Button } from "@/components/ui/button";
import { ADMIN_PATH, PASSWORD_PATH } from "@/lib/routes";

// 그림 크기입니다. 백엔드의 위치 검증 범위(TeamPositionUpdate) 안에 있어야 합니다.
const WIDTH = 1600;
const HEIGHT = 960;
// 건물 아래쪽의 바깥 공간입니다. 출근하기 전의 로봇들이 자리(seat_id) 순서로 서 있습니다.
const OUTSIDE_HEIGHT = 320;
const OUTSIDE_SPOTS: Point[] = [[290, 1135], [620, 1135], [980, 1135], [1310, 1135]];
// 주차장과 찻길 사이의 인도입니다. 로봇들이 주차한 차를 피해 이 길로 걷습니다.
const SIDEWALK_Y = 1184;
const REFRESH_MS = 5000;
const PRESENCE_MS = 60_000;
const DRAG_THRESHOLD = 6;
const KEY_STEP = 20;
const SNAP_DISTANCE = 60;
const WALK_MS_PER_PIXEL = 4.5;

// 회의실과 테이블입니다. 양옆과 위쪽에 문이 있습니다.
const MEETING = { x: 580, y: 350, width: 440, height: 380 };
const TABLE = { x: 800, y: 570, rx: 125, ry: 74 };
const MEETING_DOOR_Y = 540;
// 회의 중에도 앉은 로봇과 이름표에 가리지 않는 오른쪽 위 벽입니다.
const WHITEBOARD: Point = [904, 372];

type OfficeSpec = { at: Point; mirrored: boolean; seat: Point; secretary: ColorKey; theme: OfficeTheme };

// 네 모서리의 사무실입니다. 배열 순서가 팀원의 seat_id(1~4)이고, seat는 회의 때 앉는 자리입니다.
const OFFICES: OfficeSpec[] = [
  { at: [30, 30], mirrored: false, seat: [735, 488], secretary: "yellow", theme: { floor: "#cfe3b4", line: "#b9d398", wall: "#eef6df", accent: "#4d7c0f" } },
  { at: [1100, 30], mirrored: true, seat: [865, 488], secretary: "pink", theme: { floor: "#bfe0f2", line: "#a3cfe8", wall: "#e8f5fc", accent: "#0369a1" } },
  { at: [30, 400], mirrored: false, seat: [638, 600], secretary: "green", theme: { floor: "#fad5a0", line: "#f2c180", wall: "#fdf1de", accent: "#c2410c" } },
  { at: [1100, 400], mirrored: true, seat: [962, 600], secretary: "blue", theme: { floor: "#dccbf3", line: "#c8b0ea", wall: "#f4edfc", accent: "#7e22ce" } },
];
const OFFICE_DOOR_Y = 240;

const PANTRY = { x: 560, y: 30, width: 480, height: 260 };
const PANTRY_THEME: OfficeTheme = { floor: "#bfe3d6", line: "#a5d3c3", wall: "#e6f6f0", accent: "#0f766e" };
const PANTRY_DOOR_X = 975;

const BED_XS = [614, 704, 794, 884];
// 침대에 누운 로봇과 책상에 앉은 로봇의 위치입니다.
const BED_SPOTS: Point[] = BED_XS.map((x) => [x, 218]);
const DESK_SPOTS: Point[] = OFFICES.map(({ at, mirrored }) => deskSeat(at, mirrored));
const REST_AND_WORK_SPOTS: Point[] = [...BED_SPOTS, ...DESK_SPOTS];

function distance(a: Point, b: Point): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function officeOf(profile: TeamProfile): OfficeSpec {
  return OFFICES[(profile.seat_id - 1) % OFFICES.length];
}

function outsideSpot(profile: TeamProfile): Point {
  return OUTSIDE_SPOTS[(profile.seat_id - 1) % OUTSIDE_SPOTS.length];
}

function positionOf(profile: TeamProfile): Point {
  if (profile.position_x != null && profile.position_y != null) return clamp([profile.position_x, profile.position_y]);
  return DESK_SPOTS[(profile.seat_id - 1) % DESK_SPOTS.length];
}

function contains([x, y]: Point, area: { x: number; y: number; width: number; height: number }): boolean {
  return x >= area.x && x <= area.x + area.width && y >= area.y && y <= area.y + area.height;
}

function withoutSeat<T>(current: Record<number, T>, seatId: number): Record<number, T> {
  return Object.fromEntries(Object.entries(current).filter(([key]) => Number(key) !== seatId));
}

/** 두 지점을 잇는 길이 회의 테이블을 지나는지 확인합니다. */
function crossesTable(from: Point, to: Point): boolean {
  return Array.from({ length: 21 }, (_, index) => index / 20).some((ratio) => {
    const x = from[0] + (to[0] - from[0]) * ratio;
    const y = from[1] + (to[1] - from[1]) * ratio;
    return ((x - TABLE.x) / TABLE.rx) ** 2 + ((y - TABLE.y) / TABLE.ry) ** 2 < 1;
  });
}

/** 지금 위치에서 문과 복도를 지나 회의 자리까지 걷는 길입니다. */
function pathToSeat(start: Point, seat: Point): Point[] {
  const path: Point[] = [start];
  if (contains(start, PANTRY)) {
    path.push([PANTRY_DOOR_X, 262], [PANTRY_DOOR_X, 322], [TABLE.x, 322], [TABLE.x, 410]);
  } else if (!contains(start, MEETING)) {
    // 왼쪽에 있으면 왼쪽 복도와 문으로, 오른쪽에 있으면 오른쪽으로 들어갑니다.
    const side = start[0] < TABLE.x ? -1 : 1;
    const corridorX = TABLE.x + side * 260;
    const office = OFFICES.find(({ at: [x, y] }) => contains(start, { x, y, width: OFFICE_WIDTH, height: OFFICE_HEIGHT }));
    if (office) {
      const doorY = office.at[1] + OFFICE_DOOR_Y;
      path.push([corridorX + side * 65, doorY], [corridorX, doorY]);
    } else if (start[1] > MEETING.y + MEETING.height) {
      path.push([corridorX, 780]);
    }
    path.push([corridorX, MEETING_DOOR_Y], [TABLE.x + side * 190, MEETING_DOOR_Y]);
  }
  if (crossesTable(path[path.length - 1], seat)) path.push([TABLE.x, 440]);
  return [...path, seat];
}

/** 지금 위치에서 문과 복도를 지나 정문 밖까지 걷는 길입니다. 출근할 때는 거꾸로 걷습니다. */
function pathToGate(start: Point): Point[] {
  const path: Point[] = [start];
  const inPantry = contains(start, PANTRY);
  const side = start[0] < TABLE.x && !inPantry ? -1 : 1;
  const corridorX = TABLE.x + side * 260;
  if (inPantry) {
    path.push([PANTRY_DOOR_X, 262], [PANTRY_DOOR_X, 322], [corridorX, 322]);
  } else if (contains(start, MEETING)) {
    const door: Point = [TABLE.x + side * 190, MEETING_DOOR_Y];
    if (crossesTable(start, door)) path.push([TABLE.x, 440]);
    path.push(door, [corridorX, MEETING_DOOR_Y]);
  } else {
    const office = OFFICES.find(({ at: [x, y] }) => contains(start, { x, y, width: OFFICE_WIDTH, height: OFFICE_HEIGHT }));
    if (office) {
      const doorY = office.at[1] + OFFICE_DOOR_Y;
      path.push([corridorX + side * 65, doorY], [corridorX, doorY]);
    } else if (start[1] < 760) {
      path.push([corridorX, start[1]]);
    }
  }
  if (start[1] < 760) path.push([corridorX, 800]);
  return [...path, [TABLE.x + side * 45, 800], [TABLE.x + side * 45, 1020]];
}

/** 로봇을 길을 따라 걷게 하고 걸리는 시간을 돌려줍니다. */
function walkAlong(element: SVGGElement | undefined, path: Point[]): number {
  if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
  const lengths = path.map((point, index) => (index === 0 ? 0 : distance(point, path[index - 1])));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const duration = total * WALK_MS_PER_PIXEL;
  let walked = 0;
  const keyframes = path.map(([x, y], index) => {
    walked += lengths[index];
    return { transform: `translate(${x}px, ${y}px)`, offset: total === 0 ? undefined : Math.min(1, walked / total) };
  });
  element.getAnimations().forEach((animation) => animation.cancel());
  element.animate(keyframes, { duration });
  return duration;
}

/** 출근한 로봇들을 회의 자리로(active) 또는 원래 위치로 걷게 하고, 모두 도착하는 데 걸리는 시간을 돌려줍니다. */
function walkRobots(elements: Map<string, SVGGElement>, profiles: TeamProfile[], active: boolean): number {
  const durations = profiles
    .filter((profile) => profile.is_checked_in)
    .map((profile) => {
      const path = pathToSeat(positionOf(profile), officeOf(profile).seat);
      return walkAlong(elements.get(profile.user_id), active ? path : path.reverse());
    });
  return Math.max(0, ...durations);
}

function isResting(position: Point): boolean {
  return BED_SPOTS.some((spot) => distance(spot, position) < 2);
}

function isWorking(position: Point): boolean {
  return DESK_SPOTS.some((spot) => distance(spot, position) < 2);
}

function clamp([x, y]: Point): Point {
  return [Math.round(Math.min(WIDTH - 45, Math.max(45, x))), Math.round(Math.min(HEIGHT - 20, Math.max(150, y)))];
}

function MeetingChair({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 25} y={y - 30} width={50} height={46} rx={11} fill="#5b3a7a" stroke="#44285e" strokeWidth={2} />
      <rect x={x - 17} y={y - 22} width={34} height={28} rx={7} fill="#7c559e" />
    </g>
  );
}

function MeetingRoom({ open }: { open: boolean }) {
  const { x, y, width, height } = MEETING;
  return (
    <g>
      <rect x={x + 6} y={y + 10} width={width} height={height} rx={30} fill="#000" opacity={0.12} />
      <rect x={x} y={y} width={width} height={height} rx={30} fill="#a78bc4" stroke="#6b4a8a" strokeWidth={14} />
      <rect x={x} y={y} width={width} height={height} rx={30} fill="none" stroke="#fdf0d5" strokeWidth={6} />
      <rect x={x + 26} y={y + 26} width={width - 52} height={height - 52} rx={20} fill="none" stroke="#c4aedb" strokeWidth={3} />
      {OFFICES.map(({ seat }) => <MeetingChair key={seat.join()} x={seat[0]} y={seat[1]} />)}
      <MeetingChair x={735} y={672} />
      <MeetingChair x={865} y={672} />
      <ellipse cx={TABLE.x} cy={TABLE.y + 12} rx={TABLE.rx} ry={TABLE.ry} fill="#b9793a" stroke="#7c5a3a" strokeWidth={2} />
      <ellipse cx={TABLE.x} cy={TABLE.y} rx={TABLE.rx} ry={TABLE.ry} fill="#fde3b5" stroke="#b9793a" strokeWidth={3} />
      <PottedPlant x={TABLE.x} y={TABLE.y + 20} />
      {[[-62, -28], [62, -28], [-84, 12], [84, 12]].map(([dx, dy]) => (
        <g key={`${dx}-${dy}`} transform={`translate(${TABLE.x + dx} ${TABLE.y + dy})`} stroke="#94a3b8">
          <rect x={-11} y={-8} width={22} height={16} fill="#fff" />
          <path d="M-7 -3 H7 M-7 2 H3" />
        </g>
      ))}
      <Door at={[x, MEETING_DOOR_Y]} vertical open={open} />
      <Door at={[x + width, MEETING_DOOR_Y]} vertical open={open} />
      <Door at={[TABLE.x, y]} vertical={false} open={open} />
    </g>
  );
}

function Pantry({ open }: { open: boolean }) {
  return (
    <g>
      <Room at={[PANTRY.x, PANTRY.y]} width={PANTRY.width} height={PANTRY.height} wall={56} theme={PANTRY_THEME}>
        <rect x={20} y={12} width={330} height={30} rx={4} fill="#1f5c52" />
        <path d="M34 30 q8 -14 16 0 t16 0 t16 0 M300 22 h34 M300 31 h24" stroke="#a7f3d0" strokeWidth={2.5} fill="none" />
      </Room>
      {BED_XS.map((x) => (
        <g key={x}>
          <rect x={x - 38} y={92} width={76} height={148} rx={7} fill="#b9793a" stroke="#7c5a3a" strokeWidth={2} />
          <rect x={x - 32} y={102} width={64} height={132} rx={6} fill="#fff" />
          <rect x={x - 25} y={108} width={50} height={26} rx={8} fill="#e2e8f0" stroke="#cbd5e1" />
          <rect x={x - 32} y={166} width={64} height={68} rx={6} fill="#7db7ee" stroke="#4b8fd1" />
        </g>
      ))}
      <rect x={932} y={60} width={44} height={84} rx={4} fill="#f8fafc" stroke="#94a3b8" strokeWidth={2} />
      <path d="M932 92 H976 M968 72 V84 M968 100 V116" stroke="#94a3b8" strokeWidth={3} />
      <rect x={980} y={104} width={50} height={40} rx={3} fill="#e9b872" stroke="#7c5a3a" strokeWidth={2} />
      <rect x={990} y={78} width={26} height={34} rx={3} fill="#334155" />
      <circle cx={1003} cy={90} r={4} fill="#f87171" />
      <PottedPlant x={1010} y={208} />
      <Door at={[PANTRY_DOOR_X, PANTRY.y + PANTRY.height]} vertical={false} open={open} />
    </g>
  );
}

// 사무실 밖의 공용 로비와 복도입니다.
function Lobby() {
  return (
    <g>
      <rect width={WIDTH} height={HEIGHT} fill="url(#tw-wood)" />
      <rect x={6} y={6} width={WIDTH - 12} height={HEIGHT - 12} fill="none" stroke="#7c4a21" strokeWidth={12} />
      <rect x={710} y={HEIGHT - 16} width={180} height={16} fill="#f8e3bd" stroke="#7c4a21" strokeWidth={3} />
      <rect x={720} y={HEIGHT - 58} width={160} height={36} rx={6} fill="#94694a" stroke="#7c4a21" strokeWidth={2} />
      {[130, 1100].map((x) => (
        <g key={x}>
          <PottedPlant x={x} y={868} />
          <Sofa x={x + 40} y={820} color="#7fb0c9" shade="#3f7390" />
          <Sofa x={x + 200} y={820} color="#7fb0c9" shade="#3f7390" />
          <rect x={x + 125} y={884} width={120} height={28} rx={6} fill="#e9b872" stroke="#7c5a3a" strokeWidth={2} />
          <PottedPlant x={x + 370} y={868} />
        </g>
      ))}
    </g>
  );
}

const WORKSPACE_STYLE = `
.tw-door { transform-box: fill-box; transform-origin: 50% 0%; transition: transform .6s ease-in-out; }
.tw-door[data-open="true"] { transform: rotate(88deg); }
.tw-gate { transition: transform .6s ease-in-out; }
.tw-gate[data-open="true"][data-side="left"] { transform: translateX(-76px); }
.tw-gate[data-open="true"][data-side="right"] { transform: translateX(76px); }
.ar-scene .tw-walk { animation: ar-bob .32s ease-in-out infinite; }
.ar-scene .tw-talk { opacity: 0; animation: tw-talk 6s ease-in-out infinite; }
.ar-scene .tw-nod { animation: ar-bob 1.8s ease-in-out infinite; }
@keyframes tw-talk { 0%, 26%, 100% { opacity: 0; } 5%, 21% { opacity: 1; } }
`;

type Drag = { user_id: string; start: Point; grab: Point; from: Point; moved: boolean };

export function TeamWorkspace({ isAdmin }: { isAdmin: boolean }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<Drag | null>(null);
  // 내가 옮기거나 저장하는 사이에 도착한 예전 목록이 화면을 되돌리지 않도록 변경 횟수를 셉니다.
  const changesRef = useRef(0);
  const savingRef = useRef(0);
  const [profiles, setProfiles] = useState<TeamProfile[] | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [editing, setEditing] = useState<TeamProfile | null>(null);
  // 구글 메일 연결을 마치고 돌아오면 주소에 ?mail=결과가 있어 메일 창을 바로 엽니다.
  const [mailResult] = useState(() => new URLSearchParams(window.location.search).get("mail"));
  const [mailOpen, setMailOpen] = useState(mailResult !== null);
  const [chatOpen, setChatOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const robotsRef = useRef(new Map<string, SVGGElement>());
  const meetingRef = useRef(false);
  const walkTimerRef = useRef<number | undefined>(undefined);
  const [meeting, setMeeting] = useState(false);
  const [walking, setWalking] = useState(false);
  // 마지막으로 확인한 출근 상태와, 지금 출근하거나 퇴근하는 로봇이 걷는 길입니다.
  const seenRef = useRef(new Map<string, TeamProfile>());
  const commuteTimersRef = useRef(new Map<string, number>());
  const [commutes, setCommutes] = useState<Record<string, Point[]>>({});
  // 막 로그인해 차를 타고 오거나(driving) 차에서 내려 걷는(walking) 로봇입니다. 키는 seat_id입니다.
  const [arrivals, setArrivals] = useState<Record<number, "driving" | "walking">>({});

  useEffect(() => {
    if (mailResult !== null) window.history.replaceState(null, "", window.location.pathname);
  }, [mailResult]);

  // 회의가 시작되거나 끝나면 로봇들을 걷게 합니다. 내가 눌렀을 때와 다른 팀원이 눌렀을 때 모두 씁니다.
  const changeMeeting = useCallback((items: TeamProfile[], active: boolean) => {
    if (meetingRef.current === active) return;
    meetingRef.current = active;
    setMeeting(active);
    setWalking(true);
    window.clearTimeout(walkTimerRef.current);
    walkTimerRef.current = window.setTimeout(() => setWalking(false), walkRobots(robotsRef.current, items, active));
  }, []);

  // 출근 상태가 바뀐 로봇을 걷게 합니다. 내가 눌렀을 때와 다른 팀원이 눌렀을 때 모두 씁니다.
  const commute = useCallback((previous: TeamProfile | undefined, next: TeamProfile) => {
    const seen = seenRef.current.get(next.user_id);
    seenRef.current.set(next.user_id, next);
    if (!previous || !seen || seen.is_checked_in === next.is_checked_in) return;
    const inside = meetingRef.current ? officeOf(next).seat : positionOf(next.is_checked_in ? next : previous);
    const gatePath = pathToGate(inside);
    const spot = outsideSpot(next);
    const path: Point[] = [...gatePath, [gatePath[gatePath.length - 1][0], SIDEWALK_Y], [spot[0], SIDEWALK_Y], spot];
    if (next.is_checked_in) path.reverse();
    const duration = walkAlong(robotsRef.current.get(next.user_id), path);
    setCommutes((current) => ({ ...current, [next.user_id]: path }));
    setArrivals((current) => withoutSeat(current, next.seat_id));
    window.clearTimeout(commuteTimersRef.current.get(next.user_id));
    commuteTimersRef.current.set(
      next.user_id,
      window.setTimeout(() => {
        setCommutes((current) => Object.fromEntries(Object.entries(current).filter(([userId]) => userId !== next.user_id)));
      }, duration),
    );
  }, []);

  // 주차를 마치면 로봇이 차에서 내려 차 옆으로 걸어갑니다.
  const getOut = useCallback((seatId: number) => {
    const profile = [...seenRef.current.values()].find((item) => item.seat_id === seatId);
    if (!profile) return;
    setArrivals((current) => ({ ...current, [seatId]: "walking" }));
    const spot = outsideSpot(profile);
    const duration = walkAlong(robotsRef.current.get(profile.user_id), [[PARKING_SPOTS[(seatId - 1) % PARKING_SPOTS.length][0], spot[1]], spot]);
    window.clearTimeout(commuteTimersRef.current.get(profile.user_id));
    commuteTimersRef.current.set(
      profile.user_id,
      window.setTimeout(() => setArrivals((current) => withoutSeat(current, seatId)), duration),
    );
  }, []);

  useEffect(() => {
    let active = true;
    const commuteTimers = commuteTimersRef.current;
    function load() {
      if (document.hidden || dragRef.current || savingRef.current > 0) return;
      const changes = changesRef.current;
      adminFetch<TeamProfileList>("/auth/team/profiles")
        .then((response) => {
          if (!active || changes !== changesRef.current) return;
          setProfiles(response.items);
          // 새로 로그인한 팀원은 차를 타고 옵니다. 화면을 처음 열었을 때는 나만 타고 오고, 먼저 온 팀원의 차는 주차돼 있습니다.
          const seen = seenRef.current;
          const arrived = response.items.filter(
            (item) => item.has_joined && !item.is_checked_in && (seen.size === 0 ? item.is_own : !seen.get(item.user_id)?.has_joined),
          );
          if (arrived.length > 0) {
            setArrivals((current) => ({ ...current, ...Object.fromEntries(arrived.map((item) => [item.seat_id, "driving" as const])) }));
          }
          changeMeeting(response.items, response.meeting_active);
          response.items.forEach((item) => commute(seenRef.current.get(item.user_id), item));
          setError(null);
        })
        .catch((reason: unknown) => {
          if (active) setError(reason instanceof Error ? reason.message : "팀원을 불러오지 못했습니다.");
        });
    }
    // 작업실이 열려 있다고 알립니다. 다른 탭을 보는 동안에도 보내고, 끊기면 백엔드가 캐릭터를 없앱니다.
    // 실패해도 작업실은 보여 줍니다.
    function notifyPresence() {
      return adminFetch<{ is_member: boolean }>("/auth/team/membership").catch(() => undefined);
    }
    void notifyPresence().finally(() => {
      if (active) load();
    });
    const presenceTimer = window.setInterval(() => void notifyPresence(), PRESENCE_MS);
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.clearInterval(presenceTimer);
      window.clearTimeout(walkTimerRef.current);
      commuteTimers.forEach((commuteTimer) => window.clearTimeout(commuteTimer));
    };
  }, [changeMeeting, commute]);

  function replaceProfile(next: TeamProfile) {
    setProfiles((current) => (current ?? []).map((item) => (item.user_id === next.user_id ? next : item)));
  }

  function movePosition(userId: string, [x, y]: Point) {
    setProfiles((current) =>
      (current ?? []).map((item) => (item.user_id === userId ? { ...item, position_x: x, position_y: y } : item)),
    );
  }

  // 빈 침대나 책상 가까이에 놓으면 그 자리에 눕히거나 앉힙니다.
  function settle(userId: string, position: Point): Point {
    const taken = (profiles ?? []).filter((item) => item.user_id !== userId && item.is_checked_in).map(positionOf);
    const nearest = REST_AND_WORK_SPOTS.filter((spot) => !taken.some((other) => distance(other, spot) < 2))
      .sort((a, b) => distance(a, position) - distance(b, position))
      .at(0);
    return nearest && distance(nearest, position) < SNAP_DISTANCE ? nearest : position;
  }

  async function savePosition(userId: string, position: Point, previous: Point) {
    changesRef.current += 1;
    savingRef.current += 1;
    const changes = changesRef.current;
    movePosition(userId, position);
    try {
      await adminFetch<TeamProfile>(`/auth/team/profiles/${encodeURIComponent(userId)}/position`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ position_x: position[0], position_y: position[1] }),
      });
      setError(null);
    } catch (reason) {
      if (changes === changesRef.current) movePosition(userId, previous);
      setError(reason instanceof Error ? reason.message : "위치를 저장하지 못했습니다.");
    } finally {
      savingRef.current -= 1;
    }
  }

  async function toggleMeeting() {
    const next = !meeting;
    changesRef.current += 1;
    savingRef.current += 1;
    try {
      const saved = await adminFetch<{ is_active: boolean }>("/auth/team/meeting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: next }),
      });
      changeMeeting(profiles ?? [], saved.is_active);
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "회의 상태를 바꾸지 못했습니다.");
    } finally {
      savingRef.current -= 1;
    }
  }

  function pointerPosition(event: PointerEvent): Point | null {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return null;
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return [x, y];
  }

  function startDrag(event: PointerEvent<SVGGElement>, profile: TeamProfile) {
    const pointer = pointerPosition(event);
    if (!pointer || event.button !== 0 || dragRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const from = positionOf(profile);
    dragRef.current = { user_id: profile.user_id, start: pointer, from, grab: [from[0] - pointer[0], from[1] - pointer[1]], moved: false };
    changesRef.current += 1;
  }

  // 밖에 있거나, 회의 중이거나, 걷는 동안에는 자리를 옮기지 않습니다.
  function canMove(profile: TeamProfile): boolean {
    return profile.is_checked_in && !meeting && !walking && !commutes[profile.user_id];
  }

  function drag(event: PointerEvent<SVGGElement>, profile: TeamProfile) {
    const current = dragRef.current;
    const pointer = pointerPosition(event);
    if (!current || !pointer || !canMove(profile)) return;
    if (!current.moved && distance(pointer, current.start) < DRAG_THRESHOLD) return;
    current.moved = true;
    setDraggingId(current.user_id);
    movePosition(current.user_id, clamp([pointer[0] + current.grab[0], pointer[1] + current.grab[1]]));
  }

  function endDrag(event: PointerEvent<SVGGElement>, profile: TeamProfile) {
    const current = dragRef.current;
    const pointer = pointerPosition(event);
    dragRef.current = null;
    setDraggingId(null);
    if (!current) return;
    if (!current.moved) {
      setEditing(profile);
    } else if (pointer) {
      const dropped = clamp([pointer[0] + current.grab[0], pointer[1] + current.grab[1]]);
      void savePosition(current.user_id, settle(current.user_id, dropped), current.from);
    }
  }

  function cancelDrag() {
    const current = dragRef.current;
    dragRef.current = null;
    setDraggingId(null);
    if (current) movePosition(current.user_id, current.from);
  }

  function handleKey(event: KeyboardEvent<SVGGElement>, profile: TeamProfile) {
    const steps: Partial<Record<string, Point>> = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    };
    const step = steps[event.key];
    if (step) {
      event.preventDefault();
      if (!canMove(profile)) return;
      const from = positionOf(profile);
      void savePosition(profile.user_id, clamp([from[0] + step[0], from[1] + step[1]]), from);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setEditing(profile);
    }
  }

  /** 출근하거나 퇴근하는 로봇이 이 문을 지나가는지 확인합니다. */
  function passes(door: Point): boolean {
    return Object.values(commutes).some((path) => path.some((point) => distance(point, door) < 40));
  }

  function companyName(seatId: number): string {
    const owner = profiles?.find((profile) => profile.seat_id === seatId);
    return owner ? `${owner.nickname} 컴퍼니` : "빈 사무실";
  }

  // 팀원이 아닌 사람에게는 작업실을 보여 주지 않습니다.
  if (!profiles) {
    return error ? <p role="alert">{error}</p> : <p role="status">작업실을 여는 중입니다.</p>;
  }

  const mine = profiles.find((profile) => profile.is_own);
  const nobodyInside = !profiles.some((profile) => profile.is_checked_in);

  return (
    <section aria-label="팀 작업실" className="mx-auto w-full max-w-7xl py-6">
      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="bg-[#4f7fd6] px-6 py-4 text-center">
          <p className="text-xs font-medium tracking-widest text-white/80">프로젝트 사무실</p>
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">팀 작업실</h1>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
          <p role="status" className="text-sm text-muted-foreground">
            {walking
              ? meeting
                ? "팀원들이 회의실로 들어오는 중입니다."
                : "회의가 끝나 원래 자리로 돌아가는 중입니다."
              : meeting
                ? "회의 중입니다. 회의를 끝내면 원래 있던 자리로 돌아갑니다."
                : mine && !mine.is_checked_in
                  ? "아직 출근 전입니다. 건물 밖에 있는 내 로봇을 누르거나 출근 준비하기를 눌러 주세요."
                  : `${isAdmin ? "로봇을" : "내 로봇을"} 끌어서 옮기고, 누르면 닉네임과 모양을 바꿀 수 있습니다. 책상에 놓으면 앉아서 일하고, 탕비실 침대에 놓으면 누워서 쉽니다. 내 비서를 누르면 내 메일을 보고 쓸 수 있고, 회의실 화이트보드를 누르면 팀 채팅이 열립니다.`}
          </p>
          <div className="flex flex-wrap gap-2">
            {mine && !mine.is_checked_in && (
              <Button type="button" size="sm" onClick={() => setEditing(mine)}>
                <BriefcaseBusiness aria-hidden="true" />
                출근 준비하기
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant={mine && !mine.is_checked_in ? "outline" : "default"}
              disabled={walking || (nobodyInside && !meeting)}
              onClick={() => void toggleMeeting()}
            >
              {meeting ? <DoorOpen aria-hidden="true" /> : <Users aria-hidden="true" />}
              {meeting ? "회의 끝내기" : "회의 시작"}
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href={PASSWORD_PATH}>
                <KeyRound aria-hidden="true" />
                비밀번호 변경
              </Link>
            </Button>
            {isAdmin && (
              <Button variant="outline" size="sm" asChild>
                <Link href={ADMIN_PATH}>
                  <ShieldCheck aria-hidden="true" />
                  관리자 화면으로
                </Link>
              </Button>
            )}
          </div>
        </div>
        {error && <p role="alert" className="border-b px-5 py-2 text-sm text-destructive">{error}</p>}
        <div className="overflow-x-auto">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${WIDTH} ${HEIGHT + OUTSIDE_HEIGHT}`}
            role="group"
            aria-label="네 모서리에 팀원 사무실이 있고, 가운데에 회의실, 위쪽에 침대 4개가 있는 탕비실, 아래쪽에 공용 로비가 있습니다. 건물 밖에는 주차장과 출근하기 전의 팀원이 있습니다."
            className="ar-scene block h-auto w-full min-w-[900px] select-none"
            data-gathered={false}
          >
            <style>{SCENE_STYLE + WORKSPACE_STYLE + CAR_STYLE}</style>
            <defs>
              <pattern id="tw-wood" width={200} height={56} patternUnits="userSpaceOnUse">
                <rect width={200} height={56} fill="#f0c98f" />
                <path d="M0 1 H200 M0 29 H200 M50 1 V29 M150 29 V57" stroke="#dcae6c" strokeWidth={2} fill="none" />
              </pattern>
            </defs>
            <Lobby />
            <Outside width={WIDTH} top={HEIGHT} height={OUTSIDE_HEIGHT} gateOpen={Object.keys(commutes).length > 0} />
            <ParkingLot names={OFFICES.map((_, index) => profiles.find((profile) => profile.seat_id === index + 1)?.nickname ?? "빈 자리")} />
            {OFFICES.map(({ at, mirrored, secretary, theme }, index) => {
              const door: Point = [mirrored ? at[0] : at[0] + OFFICE_WIDTH, at[1] + OFFICE_DOOR_Y];
              return (
                <g key={at.join()}>
                  <Office
                    at={at}
                    name={companyName(index + 1)}
                    theme={theme}
                    mirrored={mirrored}
                    secretaryColor={secretary}
                    onOpenMail={mine?.seat_id === index + 1 ? () => setMailOpen(true) : undefined}
                  />
                  <Door at={door} vertical open={walking || passes(door)} />
                </g>
              );
            })}
            <Pantry open={walking || passes([PANTRY_DOOR_X, PANTRY.y + PANTRY.height])} />
            <MeetingRoom
              open={walking || passes([MEETING.x, MEETING_DOOR_Y]) || passes([MEETING.x + MEETING.width, MEETING_DOOR_Y])}
            />
            <Whiteboard x={WHITEBOARD[0]} y={WHITEBOARD[1]} meeting={meeting} onOpen={() => setChatOpen(true)} />

            {/* 로그인한 팀원만 캐릭터가 있습니다. */}
            {profiles.filter((profile) => profile.has_joined).map((profile) => {
              const outside = !profile.is_checked_in;
              const arrival = arrivals[profile.seat_id];
              const moving = arrival === "walking" || Boolean(commutes[profile.user_id]) || (walking && !outside);
              const position = outside ? outsideSpot(profile) : meeting ? officeOf(profile).seat : positionOf(profile);
              const seated = meeting && !moving && !outside;
              const dragging = draggingId === profile.user_id;
              const resting = !dragging && !meeting && !moving && isResting(position);
              const working = !dragging && !meeting && !moving && isWorking(position);
              const editable = profile.can_edit;
              const role = profile.role_key ? ROLES[profile.role_key].short : "";
              const tagWidth = 30 + profile.nickname.length * 19 + (role ? role.length * 12 + 8 : 0);
              return (
                <g
                  key={profile.user_id}
                  ref={(element) => {
                    const robots = robotsRef.current;
                    if (element) robots.set(profile.user_id, element);
                    return () => {
                      robots.delete(profile.user_id);
                    };
                  }}
                  role={editable ? "button" : undefined}
                  tabIndex={editable ? 0 : undefined}
                  aria-label={
                    editable
                      ? outside
                        ? `${profile.nickname} 로봇, 출근 준비 중. 누르면 꾸미고 출근하기`
                        : `${profile.nickname} 로봇${resting ? ", 쉬는 중" : ""}. 끌거나 방향키로 옮기고, 누르면 꾸미기`
                      : undefined
                  }
                  className={editable ? `group touch-none outline-none ${outside ? "cursor-pointer" : dragging ? "cursor-grabbing" : "cursor-grab"}` : undefined}
                  style={{
                    transform: `translate(${position[0]}px, ${position[1]}px)`,
                    transition: dragging ? "none" : "transform .4s ease-out",
                    visibility: arrival === "driving" ? "hidden" : undefined,
                  }}
                  onPointerDown={editable ? (event) => startDrag(event, profile) : undefined}
                  onPointerMove={editable ? (event) => drag(event, profile) : undefined}
                  onPointerUp={editable ? (event) => endDrag(event, profile) : undefined}
                  onPointerCancel={editable ? cancelDrag : undefined}
                  onKeyDown={editable ? (event) => handleKey(event, profile) : undefined}
                >
                  {!resting && !seated && !working && <ellipse rx={26} ry={9} fill="#1e293b" opacity={0.15} />}
                  <g className={moving ? "tw-walk" : seated || working ? "tw-nod" : undefined} style={{ animationDelay: `${profile.seat_id * 0.2}s` }}>
                    <g transform={resting ? "scale(1.05)" : seated ? "translate(0 -8) scale(1.1)" : working ? "translate(0 14) scale(1.1)" : "scale(1.1)"}>
                      <rect x={-32} y={-102} width={64} height={104} rx={20} fill="transparent" />
                      <TeamRobot color={profile.color_key} accessory={profile.accessory_key} resting={resting} seated={seated} working={working || resting} />
                    </g>
                  </g>
                  {outside && !moving && (
                    <g transform="translate(0 32)">
                      <rect x={-58} y={-14} width={116} height={28} rx={14} fill="#fef3c7" stroke="#d97706" strokeWidth={1.5} />
                      <text y={6} textAnchor="middle" fontSize={17} fontWeight={700} fill="#92400e">출근 준비 중</text>
                    </g>
                  )}
                  {seated && (
                    <g className="tw-talk" style={{ animationDelay: `${(profile.seat_id - 1) * 1.5}s` }} transform="translate(52 -92)">
                      <path d="M-20 -16 H20 Q28 -16 28 -8 V6 Q28 14 20 14 H-8 L-22 24 L-18 14 Q-28 14 -28 6 V-8 Q-28 -16 -20 -16 Z" fill="#fff" stroke={OUTLINE} strokeWidth={2} />
                      {[-12, 0, 12].map((cx) => <circle key={cx} cx={cx} cy={-1} r={3.5} fill="#475569" />)}
                    </g>
                  )}
                  {resting && <rect x={-32} y={-48} width={64} height={64} rx={6} fill="#7db7ee" stroke="#4b8fd1" />}
                  {resting && (
                    <text x={24} y={-96} fontSize={24} fontWeight={800} fill="#4f46e5">Zzz</text>
                  )}
                  <g transform={resting ? "translate(0 -14)" : seated ? "translate(0 -144)" : "translate(0 -134)"}>
                    <rect
                      x={-tagWidth / 2}
                      y={-16}
                      width={tagWidth}
                      height={32}
                      rx={16}
                      fill="#fff"
                      stroke={ROBOT_COLORS[profile.color_key].main}
                      strokeWidth={editable ? 3 : 1.5}
                      className="group-focus-visible:fill-blue-200"
                    />
                    <text y={7} textAnchor="middle" fontSize={19} fontWeight={700} fill="#334155">
                      {profile.nickname}
                      {role && <tspan dx={8} fontSize={16} fill={ROBOT_COLORS[profile.color_key].main}>{role}</tspan>}
                    </text>
                  </g>
                </g>
              );
            })}
            {profiles.filter((profile) => profile.has_joined).map((profile) => (
              <TeamCar
                key={profile.user_id}
                seatId={profile.seat_id}
                color={profile.color_key}
                driving={arrivals[profile.seat_id] === "driving"}
                onParked={getOut}
              />
            ))}
          </svg>
        </div>
      </div>
      {mailOpen && mine && <TeamMail nickname={mine.nickname} result={mailResult} onClose={() => setMailOpen(false)} />}
      {chatOpen && <TeamChat onClose={() => setChatOpen(false)} />}
      {editing && (
        <TeamProfileEditor
          key={editing.user_id}
          profile={editing}
          onSaved={(saved) => {
            changesRef.current += 1;
            commute(editing, saved);
            replaceProfile(saved);
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}
