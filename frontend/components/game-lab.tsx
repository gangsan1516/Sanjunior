"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DevReportPanel } from "@/components/dev-report-panel";
import { Button } from "@/components/ui/button";
import { ADMIN_PATH } from "@/lib/routes";

const CYAN = "#67e8f9";
const OUTLINE = "#8a97b4";

const LAB_STYLE = `
.gl-scene .gl-spin, .gl-scene .gl-spin-back { transform-box: fill-box; transform-origin: center; }
.gl-scene .gl-spin { animation: gl-spin 14s linear infinite; }
.gl-scene .gl-spin-back { animation: gl-spin 9s linear infinite reverse; }
.gl-scene .gl-pulse { animation: gl-pulse 2.4s ease-in-out infinite; }
.gl-scene .gl-float { animation: gl-float 3s ease-in-out infinite; }
.gl-scene .gl-type { animation: gl-type .4s steps(2) infinite; }
.gl-scene .gl-scan { animation: gl-scan 4s ease-in-out infinite; }
.gl-scene .gl-press:hover .gl-ring, .gl-scene .gl-press:focus-visible .gl-ring { opacity: 1; }
@keyframes gl-spin { to { transform: rotate(360deg); } }
@keyframes gl-pulse { 0%, 100% { opacity: .45; } 50% { opacity: 1; } }
@keyframes gl-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
@keyframes gl-type { 0% { transform: translateY(0); } 100% { transform: translateY(2px); } }
@keyframes gl-scan { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(120px); } }
@media (prefers-reduced-motion: reduce) { .gl-scene * { animation: none !important; } }
`;

function pressKey(event: KeyboardEvent<SVGGElement>, action: () => void) {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  action();
}

// 벽 가운데의 동력로입니다. 누르면 자비스의 개발 보고서가 나옵니다.
function Reactor({ onOpen }: { onOpen: () => void }) {
  return (
    <g
      transform="translate(500 165)"
      role="button"
      tabIndex={0}
      aria-label="동력로. 누르면 지난밤 개발 보고서 열기"
      className="gl-press cursor-pointer outline-none"
      onClick={onOpen}
      onKeyDown={(event) => pressKey(event, onOpen)}
    >
      <circle r={150} fill="url(#gl-glow)" className="gl-pulse" />
      <circle r={96} fill="#0b1a30" stroke="#334a6b" strokeWidth={8} />
      <circle className="gl-spin" r={80} fill="none" stroke={CYAN} strokeWidth={9} strokeDasharray="36 14.26" />
      <circle className="gl-spin-back" r={60} fill="none" stroke="#38bdf8" strokeWidth={3} strokeDasharray="10 8.85" />
      <circle r={46} fill="#0e2a47" stroke={CYAN} strokeWidth={2} />
      <polygon points="0,-32 28,16 -28,16" fill="none" stroke={CYAN} strokeWidth={5} strokeLinejoin="round" />
      <circle className="gl-pulse" r={14} fill="#ecfeff" />
      <circle className="gl-ring" r={104} fill="none" stroke="#fde68a" strokeWidth={4} opacity={0} />
      <text y={132} textAnchor="middle" fontSize={15} fontWeight={800} fill="#a5f3fc">눌러서 보고서 열기</text>
    </g>
  );
}

// 유리 보관함에 서 있는 로봇 슈트입니다.
function SuitPod({ x, main, trim }: { x: number; main: string; trim: string }) {
  return (
    <g transform={`translate(${x} 118)`}>
      <rect width={86} height={222} rx={14} fill="#0b1a30" stroke="#334a6b" strokeWidth={3} />
      <rect x={7} y={8} width={72} height={204} rx={10} fill="url(#gl-pod)" />
      <g transform="translate(43 40)" stroke="#0b1220" strokeWidth={1.5} strokeLinejoin="round">
        <path d="M-15 2 Q-15 -20 0 -20 Q15 -20 15 2 L10 20 H-10 Z" fill={main} />
        <path d="M-10 -4 H10 L7 16 H-7 Z" fill={trim} />
        <path d="M-7 2 L-2 4 M7 2 L2 4" stroke="#ecfeff" strokeWidth={3} />
        <path d="M-25 26 H25 L19 78 H-19 Z" fill={main} />
        <path d="M-12 56 H12 L9 78 H-9 Z" fill={trim} />
        <circle cx={0} cy={42} r={7} fill="#ecfeff" className="gl-pulse" />
        <rect x={-33} y={28} width={11} height={34} rx={5} fill={main} />
        <rect x={22} y={28} width={11} height={34} rx={5} fill={main} />
        <rect x={-33} y={60} width={11} height={24} rx={5} fill={trim} />
        <rect x={22} y={60} width={11} height={24} rx={5} fill={trim} />
        <path d="M-18 80 H-2 V118 H-16 Z M18 80 H2 V118 H16 Z" fill={trim} />
        <path d="M-17 118 H-2 V152 H-20 Z M17 118 H2 V152 H20 Z" fill={main} />
      </g>
      <rect className="gl-scan" x={9} y={34} width={68} height={2} fill={CYAN} opacity={0.7} />
      <path d="M16 18 L30 18 L16 60 Z" fill="#fff" opacity={0.12} />
    </g>
  );
}

function HoloScreen({ x, y, width, height, title, children }: { x: number; y: number; width: number; height: number; title: string; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={width} height={height} rx={8} fill="#0ea5e9" fillOpacity={0.14} stroke={CYAN} strokeWidth={1.5} />
      <text x={10} y={18} fontSize={11} fontWeight={700} fill={CYAN}>
        {title}
      </text>
      {children}
    </g>
  );
}

function LabRobot({ accent, chef = false }: { accent: string; chef?: boolean }) {
  return (
    <g>
      <ellipse rx={24} ry={7} fill="#000" opacity={0.35} />
      <rect x={-11} y={-17} width={9} height={17} rx={4} fill="#e2e8f0" stroke={OUTLINE} />
      <rect x={2} y={-17} width={9} height={17} rx={4} fill="#e2e8f0" stroke={OUTLINE} />
      <rect x={-17} y={-48} width={34} height={33} rx={12} fill={accent} stroke={OUTLINE} />
      <circle cy={-32} r={5} fill="#ecfeff" className="gl-pulse" />
      <g className={chef ? "gl-type" : undefined}>
        <rect x={-25} y={-43} width={9} height={22} rx={4} fill="#fff" stroke={OUTLINE} />
        <rect x={16} y={-43} width={9} height={22} rx={4} fill="#fff" stroke={OUTLINE} />
      </g>
      <rect x={-23} y={-82} width={46} height={36} rx={15} fill="#fff" stroke={OUTLINE} />
      <rect x={-17} y={-76} width={34} height={22} rx={9} fill="#1e2745" />
      <path d="M-11 -64 q4 -6 8 0 M3 -64 q4 -6 8 0" fill="none" stroke={CYAN} strokeWidth={2.5} strokeLinecap="round" />
      {chef ? (
        <>
          <rect x={-13} y={-93} width={26} height={13} rx={3} fill="#fff" stroke={OUTLINE} />
          {[[-9, -98], [0, -102], [9, -98]].map(([cx, cy]) => (
            <circle key={cx} cx={cx} cy={cy} r={8} fill="#fff" stroke={OUTLINE} />
          ))}
          <rect x={-12} y={-93} width={24} height={6} fill="#fff" />
        </>
      ) : (
        <>
          <line y1={-82} y2={-91} stroke={OUTLINE} strokeWidth={2} />
          <circle cy={-93} r={4} fill={accent} />
        </>
      )}
      {/* 헤드셋 */}
      <path d="M-24 -66 Q-24 -88 0 -88 Q24 -88 24 -66" fill="none" stroke="#1e293b" strokeWidth={3} />
      <rect x={-29} y={-72} width={8} height={14} rx={4} fill={accent} stroke="#1e293b" />
      <rect x={21} y={-72} width={8} height={14} rx={4} fill={accent} stroke="#1e293b" />
    </g>
  );
}

function NameTag({ y, text, color }: { y: number; text: string; color: string }) {
  const width = 24 + text.length * 12;
  return (
    <g transform={`translate(0 ${y})`}>
      <rect x={-width / 2} y={-13} width={width} height={25} rx={12} fill="#fff" stroke={color} strokeWidth={2} />
      <text y={5} textAnchor="middle" fontSize={13} fontWeight={700} fill="#334155">
        {text}
      </text>
    </g>
  );
}

export function GameLab() {
  const [reportOpen, setReportOpen] = useState(false);
  const hearReport = () => setReportOpen(true);

  return (
    <section aria-label="게임 개발실" className="mx-auto w-full max-w-5xl px-4 py-6">
      <div className="overflow-hidden rounded-2xl border border-slate-700 bg-[#0b1220] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 px-5 py-4">
          <div>
            <h1 className="text-2xl font-extrabold text-cyan-100">게임 개발실</h1>
            <p className="text-sm text-slate-300">평소에는 요리 담당, 여기서는 게임 개발자입니다.</p>
          </div>
          <Button variant="secondary" size="sm" asChild>
            <Link href={ADMIN_PATH}>
              <ArrowLeft aria-hidden="true" />
              식당으로 돌아가기
            </Link>
          </Button>
        </div>
        <svg
          viewBox="0 0 1000 600"
          role="group"
          aria-label="동력로와 로봇 슈트, 홀로그램 화면이 있는 게임 개발실입니다. 요리사 로봇이 게임을 만들고, 라운지에서 에이전트 듀엣이 보고를 기다립니다."
          className="gl-scene block h-auto w-full"
        >
          <style>{LAB_STYLE}</style>
          <defs>
            <linearGradient id="gl-wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0b1428" />
              <stop offset="100%" stopColor="#1a2b4a" />
            </linearGradient>
            <linearGradient id="gl-floor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22375c" />
              <stop offset="100%" stopColor="#0d182c" />
            </linearGradient>
            <linearGradient id="gl-pod" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#164e63" />
              <stop offset="100%" stopColor="#0c4a6e" stopOpacity={0.35} />
            </linearGradient>
            <radialGradient id="gl-glow">
              <stop offset="0%" stopColor={CYAN} stopOpacity={0.55} />
              <stop offset="100%" stopColor={CYAN} stopOpacity={0} />
            </radialGradient>
          </defs>

          <rect width={1000} height={360} fill="url(#gl-wall)" />
          <g stroke="#2b4168" strokeWidth={2}>
            {[110, 330, 670, 890].map((x) => (
              <line key={x} x1={x} y1={0} x2={x} y2={360} />
            ))}
            <line x1={0} y1={70} x2={1000} y2={70} />
          </g>
          <rect y={360} width={1000} height={240} fill="url(#gl-floor)" />
          <g stroke={CYAN} strokeOpacity={0.16}>
            {[-400, -150, 100, 300, 500, 700, 900, 1150, 1400].map((x) => (
              <line key={x} x1={500 + (x - 500) * 0.45} y1={360} x2={x} y2={600} />
            ))}
            {[390, 432, 490, 560].map((y) => (
              <line key={y} x1={0} y1={y} x2={1000} y2={y} />
            ))}
          </g>
          <line x1={0} y1={360} x2={1000} y2={360} stroke={CYAN} strokeWidth={3} className="gl-pulse" />

          <Reactor onOpen={hearReport} />
          <SuitPod x={26} main="#b91c1c" trim="#fbbf24" />
          <SuitPod x={126} main="#475569" trim="#cbd5e1" />
          <SuitPod x={226} main="#1d4ed8" trim="#fbbf24" />

          <HoloScreen x={690} y={86} width={284} height={150} title="GAME BUILD">
            <path d="M12 118 H272" stroke={CYAN} strokeWidth={2} />
            <path d="M40 118 V96 H92 V118 M120 86 H170 V98 H120 Z M196 118 V70 H244 V118" fill="#38bdf8" fillOpacity={0.35} stroke={CYAN} />
            <circle cx={144} cy={66} r={6} fill="#fbbf24" />
            <g className="gl-float">
              <rect x={58} y={70} width={16} height={18} rx={4} fill="#f87171" />
              <circle cx={62} cy={78} r={1.6} fill="#fff" />
              <circle cx={69} cy={78} r={1.6} fill="#fff" />
            </g>
            <text x={12} y={138} fontSize={11} fill="#bae6fd">
              STAGE 01 테스트 중
            </text>
          </HoloScreen>
          <HoloScreen x={690} y={250} width={284} height={76} title="CODE">
            {[[12, 90, "#f0abfc"], [110, 60, CYAN], [180, 80, "#fde68a"]].map(([x, width, color]) => (
              <rect key={x} x={x} y={30} width={width} height={6} rx={3} fill={String(color)} opacity={0.8} />
            ))}
            {[[26, 120, CYAN], [156, 70, "#86efac"]].map(([x, width, color]) => (
              <rect key={x} x={x} y={44} width={width} height={6} rx={3} fill={String(color)} opacity={0.8} />
            ))}
            <rect x={12} y={58} width={150} height={6} rx={3} fill="#f0abfc" opacity={0.8} />
          </HoloScreen>

          {/* 작업대와 게임 개발자 */}
          <g transform="translate(330 470)">
            <LabRobot accent="#ef5b4f" chef />
            <NameTag y={-132} text="게임 개발자" color="#ef5b4f" />
          </g>
          <g stroke="#0b1220" strokeWidth={2} strokeLinejoin="round">
            <polygon points="176,446 484,446 508,476 152,476" fill="#4b6288" />
            <rect x={152} y={476} width={356} height={16} fill="#334a6b" />
            <rect x={172} y={492} width={26} height={62} fill="#26395a" />
            <rect x={462} y={492} width={26} height={62} fill="#26395a" />
          </g>
          <rect x={300} y={454} width={60} height={11} rx={3} fill="#0b1220" stroke={CYAN} />
          <g transform="translate(220 404)">
            <g className="gl-float" fill="#38bdf8" fillOpacity={0.3} stroke={CYAN} strokeWidth={2}>
              <path d="M-26 -10 H26 Q38 -10 38 8 Q38 24 27 20 L16 10 H-16 L-27 20 Q-38 24 -38 8 Q-38 -10 -26 -10 Z" />
              <path d="M-22 0 H-10 M-16 -6 V6" />
              <circle cx={14} cy={3} r={3} />
              <circle cx={23} cy={-3} r={3} />
            </g>
          </g>
          <polygon points="196,452 244,452 262,424 178,424" fill={CYAN} opacity={0.14} />
          <g transform="translate(430 452)" stroke="#0b1220" strokeWidth={1.5}>
            <rect x={-16} y={-8} width={32} height={8} rx={2} fill="#64748b" />
            <path d="M-4 -8 L-14 -44 L-6 -46 L6 -8 Z" fill="#fbbf24" />
            <path d="M-14 -44 L16 -64 L20 -57 L-8 -38 Z" fill="#fbbf24" />
            <circle cx={-10} cy={-43} r={6} fill="#475569" />
            <path d="M16 -66 L28 -62 M18 -56 L28 -52" stroke="#cbd5e1" strokeWidth={4} strokeLinecap="round" />
          </g>

          {/* 라운지 */}
          <ellipse cx={776} cy={536} rx={206} ry={46} fill="#0e7490" fillOpacity={0.35} stroke={CYAN} strokeOpacity={0.6} />
          <g stroke="#0b1220" strokeWidth={2}>
            <rect x={640} y={424} width={272} height={74} rx={18} fill="#1e40af" />
            <rect x={622} y={458} width={34} height={62} rx={14} fill="#1d4ed8" />
            <rect x={896} y={458} width={34} height={62} rx={14} fill="#1d4ed8" />
            <rect x={650} y={480} width={252} height={36} rx={10} fill="#2563eb" />
          </g>
          <text x={776} y={446} textAnchor="middle" fontSize={13} fontWeight={800} fill="#dbeafe">
            LOUNGE
          </text>
          <g
            role="button"
            tabIndex={0}
            aria-label="에이전트 듀엣에게 지난밤 개발 보고 받기"
            className="gl-press cursor-pointer outline-none"
            onClick={hearReport}
            onKeyDown={(event) => pressKey(event, hearReport)}
          >
            <ellipse className="gl-ring" cx={776} cy={540} rx={104} ry={20} fill="none" stroke="#fde68a" strokeWidth={3} opacity={0} />
            <g transform="translate(722 540)">
              <LabRobot accent="#22d3ee" />
            </g>
            <g transform="translate(830 540)">
              <LabRobot accent="#a78bfa" />
            </g>
            <g transform="translate(776 404)">
              <rect x={-126} y={-20} width={252} height={38} rx={19} fill="#fff" stroke="#22d3ee" strokeWidth={2} />
              <polygon points="-10,17 10,17 0,29" fill="#fff" stroke="#22d3ee" strokeWidth={2} />
              <rect x={-9} y={13} width={18} height={5} fill="#fff" />
              <text y={5} textAnchor="middle" fontSize={15} fontWeight={800} fill="#0e7490">
                {reportOpen ? "보고드리겠습니다, 대표님!" : "눌러서 지난밤 보고 받기"}
              </text>
            </g>
            <g transform="translate(776 574)">
              <NameTag y={0} text="에이전트 듀엣" color="#22d3ee" />
            </g>
          </g>
        </svg>
      </div>
      <DevReportPanel open={reportOpen} onOpenChange={setReportOpen} />
    </section>
  );
}
