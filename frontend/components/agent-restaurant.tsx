"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BriefcaseBusiness, Crown, DoorOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MailBriefing } from "@/components/mail-briefing";
import { adminFetch, type InboxPage } from "@/components/mail-manager";
import { RestaurantRobot, type RobotLook } from "@/components/restaurant-robot";
import {
  Bar, Bubble, Chair, Chandeliers, DiningTable, EntrancePlant, FortuneTable, HostDesk, iso, KitchenBack, KitchenPass,
  MailDesk, OfficeBack, OfficeFront, OfficeGlass, Piano, Plants, Room, SCENE_HEIGHT, SCENE_WIDTH, type Point,
} from "@/components/restaurant-scene";
import { ADMIN_GAME_LAB_PATH, SAJU_PATH, WORKSPACE_PATH } from "@/lib/routes";

export { OUTLINE } from "@/components/restaurant-robot";
export type { Point } from "@/components/restaurant-scene";

// 마지막으로 확인한 문의 메일의 created_at입니다. 이보다 나중에 온 메일만 머리 위 숫자로 셉니다.
const MAIL_SEEN_KEY = "mail_last_seen_at";

function readSeenAt(): string | null {
  try {
    return localStorage.getItem(MAIL_SEEN_KEY);
  } catch {
    return null;
  }
}

// 직원 명단입니다. 새 에이전트에게 역할을 줄 때 여기에 추가합니다. action이 있으면 눌러서 담당 화면을 엽니다. role은 이름표 둘째 줄에 적는 개발 역할입니다.
type StaffAction = "game-lab" | "saju" | "mail";
type StaffSpec = { key: string; title: string; role?: string; look: RobotLook; accent: string; at: Point; action?: StaffAction };

const KITCHEN_STAFF: StaffSpec[] = [
  { key: "chef", title: "요리 담당", look: "chef", accent: "#dc4a3d", at: [3, 2.5], action: "game-lab" },
  { key: "cook", title: "부주방장", look: "cook", accent: "#f59e0b", at: [4.9, 2.5] },
  { key: "baker", title: "디저트 담당", role: "아키텍트", look: "baker", accent: "#ec4899", at: [6.8, 2.5] },
  { key: "dishwasher", title: "설거지 담당", look: "dishwasher", accent: "#3b82f6", at: [8.4, 2] },
];
const PIANIST: StaffSpec = { key: "pianist", title: "연주 담당", role: "오퍼레이터", look: "pianist", accent: "#a855f7", at: [10.6, 1.6] };
const SOMMELIER: StaffSpec = { key: "sommelier", title: "와인 담당", role: "데이터 관리자", look: "sommelier", accent: "#be123c", at: [1.1, 7.2] };
const FORTUNE: StaffSpec = { key: "fortune", title: "사주 담당", look: "fortune", accent: "#6366f1", at: [18.5, 7.9], action: "saju" };
const MAIL: StaffSpec = { key: "mail", title: "메일 담당", look: "mail", accent: "#059669", at: [18.6, 11.6], action: "mail" };
const HOST: StaffSpec = { key: "host", title: "안내 담당", role: "퍼블리셔", look: "host", accent: "#0ea5e9", at: [1.5, 11.3] };
const SECRETARY: StaffSpec = { key: "secretary", title: "대표 비서", look: "secretary", accent: "#0d9488", at: [14.9, 1.2] };
const FRONT_STAFF: StaffSpec[] = [
  { key: "server-3", title: "서빙 담당 3", role: "데브옵스", look: "server", accent: "#8b5cf6", at: [14.7, 9.4] },
  { key: "manager", title: "지배인", role: "디벨로퍼", look: "manager", accent: "#b45309", at: [7, 12.8] },
];
// 테이블 사이를 오가는 직원입니다. 손님 줄 사이에서 움직이도록 줄마다 따로 그립니다.
const WALKING_STAFF: StaffSpec[] = [
  { key: "server-1", title: "서빙 담당", role: "데브옵스", look: "server", accent: "#8b5cf6", at: [3.6, 9.4] },
  { key: "server-2", title: "서빙 담당 2", role: "데브옵스", look: "server", accent: "#8b5cf6", at: [8.4, 9.4] },
];

// 테이블마다 의자가 두 개 있고, guests에 넣은 손님만 앉습니다. title을 넣으면 그 손님에게 역할 이름표가 붙습니다.
type GuestSpec = { look: RobotLook; accent: string; body: string; title?: string };
type TableSpec = { at: Point; guests: GuestSpec[] };

const BACK_TABLES: TableSpec[] = [
  { at: [5.2, 7.2], guests: [{ look: "fedora", accent: "#64748b", body: "#dbeafe" }, { look: "ribbon", accent: "#f43f5e", body: "#ffe4e6" }] },
  { at: [9, 7.2], guests: [] },
  { at: [12.8, 7.2], guests: [{ look: "beret", accent: "#dc2626", body: "#fef3c7" }, { look: "cap", accent: "#2563eb", body: "#e0f2fe" }] },
];
const FRONT_TABLES: TableSpec[] = [
  { at: [5.2, 11.3], guests: [] },
  { at: [9, 11.3], guests: [{ look: "ribbon", accent: "#db2777", body: "#fce7f3" }, { look: "fedora", accent: "#78350f", body: "#fef9c3" }] },
  { at: [12.8, 11.3], guests: [] },
];
const GUEST_COUNT = [...BACK_TABLES, ...FRONT_TABLES].reduce((sum, table) => sum + table.guests.length, 0);
const STAFF_COUNT = KITCHEN_STAFF.length + FRONT_STAFF.length + WALKING_STAFF.length + 6;

// 대표님이 정문에서 레드카펫을 따라 대표실 의자까지 걷는 길입니다.
const BOSS_PATH: Point[] = [[0.9, 14.1], [5.4, 14.7], [16.6, 14.1], [16.6, 4.7], [15.7, 4.3], [15.7, 1.9], [17.6, 1.9]].map(
  ([x, y]) => iso(x, y),
);
const GREETING_STOP = 1;
const OFFICE_STOP = BOSS_PATH.length - 1;
const WALK_SPEED = 0.26; // 1ms에 움직이는 거리(px)
const GREETING_MS = 3000;

function legDuration(from: number, to: number): number {
  const [startX, startY] = BOSS_PATH[from];
  const [endX, endY] = BOSS_PATH[to];
  return Math.hypot(endX - startX, endY - startY) / WALK_SPEED;
}

export const SCENE_STYLE = `
.ar-scene .ar-bob { animation: ar-bob 1.4s ease-in-out infinite; }
.ar-scene .ar-stir { transform-box: fill-box; transform-origin: 20% 10%; animation: ar-stir .9s ease-in-out infinite; }
.ar-scene .ar-scrub { transform-box: fill-box; transform-origin: 50% 10%; animation: ar-scrub .5s ease-in-out infinite; }
.ar-scene .ar-glow { animation: ar-glow 1.6s ease-in-out infinite; }
.ar-scene .ar-type { animation: ar-type .4s steps(2) infinite; }
.ar-scene .ar-walk { animation: ar-walk 7s ease-in-out infinite; }
.ar-scene .ar-steam { animation: ar-rise 2.4s ease-out infinite; }
.ar-scene .ar-wave { transform-box: fill-box; transform-origin: 50% 90%; }
.ar-scene[data-greeting="true"] .ar-staff .ar-wave { animation: ar-wave .8s ease-in-out .6s 4; }
.ar-scene .ar-action:hover .ar-label, .ar-scene .ar-action:focus-visible .ar-label { stroke: #1e293b; stroke-width: 3; }
.ar-scene .ar-action:focus-visible .ar-shadow { opacity: .45; }
@keyframes ar-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
@keyframes ar-stir { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-24deg); } }
@keyframes ar-scrub { 0%, 100% { transform: rotate(-12deg); } 50% { transform: rotate(14deg); } }
@keyframes ar-glow { 0%, 100% { opacity: .25; } 50% { opacity: .8; } }
@keyframes ar-type { 0% { transform: translateY(0); } 100% { transform: translateY(2px); } }
@keyframes ar-walk { 0%, 10%, 95%, 100% { transform: translate(0, 0); } 45%, 60% { transform: translate(100.8px, 50.4px); } }
@keyframes ar-rise { 0% { transform: translateY(0); opacity: 0; } 20% { opacity: .8; } 100% { transform: translateY(-26px); opacity: 0; } }
@keyframes ar-wave { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-150deg); } }
@media (prefers-reduced-motion: reduce) {
  .ar-scene * { animation: none !important; transition-duration: 0s !important; transition-delay: 0s !important; }
}
`;

function Table({ spec }: { spec: TableSpec }) {
  const [x, y] = spec.at;
  const seats: Point[] = [[x - 1.3, y], [x, y - 1.3]];
  return (
    <>
      {seats.map((seat, index) => {
        const [seatX, seatY] = iso(...seat);
        const guest = spec.guests.at(index);
        return (
          <g key={index} transform={`translate(${seatX} ${seatY})`}>
            <Chair />
            {guest && <RestaurantRobot look={guest.look} accent={guest.accent} body={guest.body} label={guest.title} smiling />}
          </g>
        );
      })}
      <DiningTable x={x} y={y} />
    </>
  );
}

export function AgentRestaurant() {
  const router = useRouter();
  // 주소록에서 이름을 누르면 ?to=이메일 로 들어와 메일 쓰기를 바로 엽니다.
  const composeTo = useSearchParams().get("to") ?? "";
  const [step, setStep] = useState({ from: 0, to: 0 });
  const [target, setTarget] = useState(GREETING_STOP);
  const [autoEnter, setAutoEnter] = useState(true);
  const [mailCount, setMailCount] = useState<number | null>(null);
  const [mailOpen, setMailOpen] = useState(composeTo !== "");
  const [mailError, setMailError] = useState<string | null>(null);
  const [inbox, setInbox] = useState<InboxPage | null>(null);
  // 메일 담당을 눌렀을 때 머리 위에 있던 숫자입니다. 숫자를 지운 뒤에도 자비스가 몇 건인지 말합니다.
  const [reportedCount, setReportedCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const seenAt = readSeenAt();
    const query = seenAt ? `&since=${encodeURIComponent(seenAt)}` : "";
    adminFetch<InboxPage>(`/auth/mail/inbox?page=1${query}`)
      .then((response) => {
        if (!active) return;
        setMailCount(response.new_count);
        setInbox(response);
      })
      .catch((reason: unknown) => {
        if (active) setMailError(reason instanceof Error ? reason.message : "메일을 확인하지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, []);

  // 대표님을 목적지까지 한 구간씩 걷게 합니다. 처음에는 인사를 받고 나서 대표실로 들어갑니다.
  useEffect(() => {
    const walking = legDuration(step.from, step.to);
    if (step.to !== target) {
      const next = step.to + (target > step.to ? 1 : -1);
      const timer = window.setTimeout(() => setStep({ from: step.to, to: next }), walking);
      return () => window.clearTimeout(timer);
    }
    if (!autoEnter) return;
    const timer = window.setTimeout(() => {
      setAutoEnter(false);
      setTarget(OFFICE_STOP);
    }, walking + GREETING_MS);
    return () => window.clearTimeout(timer);
  }, [step, target, autoEnter]);

  const greeting = step.to <= GREETING_STOP;
  const goingToOffice = target === OFFICE_STOP;
  const [bossX, bossY] = BOSS_PATH[step.to];

  function toggleOffice() {
    setAutoEnter(false);
    setTarget(goingToOffice ? GREETING_STOP : OFFICE_STOP);
  }

  // 메일 관리를 열면 지금까지 온 메일을 확인한 것으로 보고 숫자를 지웁니다.
  function openMail() {
    setMailOpen(true);
    setReportedCount(mailCount);
    setMailCount(0);
    const latestMailAt = inbox?.items[0]?.created_at;
    if (latestMailAt) {
      try {
        localStorage.setItem(MAIL_SEEN_KEY, latestMailAt);
      } catch {
        // 저장할 수 없으면 다음 방문에 다시 숫자가 보입니다.
      }
    }
  }

  const actions: Record<StaffAction, { onSelect: () => void; label: string }> = {
    "game-lab": { onSelect: () => router.push(ADMIN_GAME_LAB_PATH), label: "게임 개발실 들어가기" },
    saju: { onSelect: () => router.push(SAJU_PATH), label: "사주풀이 열기" },
    mail: { onSelect: openMail, label: "메일 관리 열기" },
  };

  function renderStaff(spec: StaffSpec, walks = false) {
    const [x, y] = iso(...spec.at);
    const action = spec.action ? actions[spec.action] : null;
    return (
      <g key={spec.key} className="ar-staff" transform={`translate(${x} ${y})`}>
        <g className={walks ? "ar-walk" : undefined}>
          <RestaurantRobot
            look={spec.look}
            accent={spec.accent}
            label={spec.title}
            role={spec.role}
            smiling={greeting}
            badge={spec.action === "mail" ? (mailCount ?? 0) : 0}
            onSelect={action?.onSelect}
            selectLabel={action?.label}
          />
        </g>
      </g>
    );
  }

  return (
    <section aria-label="AI 비서 파인다이닝" className="mx-auto w-full max-w-7xl px-4 py-6">
      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm dark:bg-card">
        <div className="bg-[#1e3a5f] px-6 py-4 text-center">
          <p className="text-sm font-medium text-amber-200">관리자 모드</p>
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">AI 비서 파인다이닝</h1>
        </div>
        {/* 좁은 화면에서는 장면을 줄이지 않고 옆으로 밀어서 봅니다. */}
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="파인다이닝 전경">
          <svg
            viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}
            role="group"
            aria-label={`직원 ${STAFF_COUNT}명과 손님 ${GUEST_COUNT}명이 있는 파인다이닝입니다. ${goingToOffice ? "대표님은 대표실에 있습니다." : "대표님은 홀에서 인사를 받고 있습니다."}`}
            className="ar-scene block h-auto w-full min-w-[60rem] bg-gradient-to-b from-[#e8eef6] to-[#f7f1e6]"
            data-greeting={greeting}
          >
            <style>{SCENE_STYLE}</style>
            <Room />
            <KitchenBack />
            {KITCHEN_STAFF.map((spec) => renderStaff(spec))}
            <KitchenPass />
            {renderStaff(PIANIST)}
            <Piano />
            {renderStaff(SOMMELIER)}
            <Bar />
            {BACK_TABLES.map((spec) => (
              <Table key={spec.at.join()} spec={spec} />
            ))}
            {WALKING_STAFF.map((spec) => renderStaff(spec, true))}
            <EntrancePlant />
            {renderStaff(HOST)}
            <HostDesk />
            {FRONT_TABLES.map((spec) => (
              <Table key={spec.at.join()} spec={spec} />
            ))}
            {FRONT_STAFF.map((spec) => renderStaff(spec))}
            <OfficeBack />
            {renderStaff(SECRETARY)}
            <g
              style={{
                transform: `translate(${bossX}px, ${bossY}px)`,
                transition: `transform ${legDuration(step.from, step.to)}ms linear`,
              }}
            >
              <RestaurantRobot look="boss" accent="#10b981" label="대표님 (나)" smiling />
            </g>
            <OfficeFront />
            <OfficeGlass />
            <Plants />
            {renderStaff(FORTUNE)}
            <FortuneTable />
            {renderStaff(MAIL)}
            <MailDesk />
            <Chandeliers />
            {greeting && <Bubble at={iso(5.4, 14.7, 165)}>어서 오세요, 대표님!</Bubble>}
          </svg>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
          <p role="status" className="text-sm text-muted-foreground">
            직원 {STAFF_COUNT}명, 손님 {GUEST_COUNT}명.
            {goingToOffice ? " 대표님은 대표실에 있습니다." : " 대표님은 홀에서 인사를 받고 있습니다."}
            {mailCount != null && mailCount > 0 && ` 새 문의 메일이 ${mailCount}건 있습니다.`}
            {" 이름표에 색이 채워진 직원을 누르면 맡은 관리 화면이 열립니다."}
            {mailError && ` (메일 확인 실패: ${mailError})`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={toggleOffice}>
              {goingToOffice ? <DoorOpen aria-hidden="true" /> : <Crown aria-hidden="true" />}
              {goingToOffice ? "홀로 나가기" : "대표실로 가기"}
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
      {mailOpen && (
        <MailBriefing
          inbox={inbox}
          newCount={reportedCount ?? inbox?.new_count ?? 0}
          failed={mailError !== null}
          initialTo={composeTo}
          onClose={() => setMailOpen(false)}
        />
      )}
    </section>
  );
}
