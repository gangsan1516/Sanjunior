import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SAJU_FOUR_PILLARS_PATH } from "@/lib/routes";
import {
  Hologram,
  ROBOT_CANVAS as CANVAS,
  ROBOT_LINE as LINE,
  ROBOT_SEAL as SEAL,
  ROBOT_SIGNAL as SIGNAL,
  ROBOT_GROUND,
  ROBOT_WIDTH,
  RobotAnimal,
  robotEye,
} from "@/components/saju-robots";

// 사주 영역의 아이덴티티 '결 AI'입니다. 십이간지 동물 로봇들이 홀로그램으로 사주를 읽어 주는 콘셉트이며,
// 먹색 캔버스, 한지색 선, 하늘색 신호, 붉은 낙관, 오행 다섯 색을 씁니다.
const FIVE_ELEMENTS = [
  { name: "木", color: "#46b36a" },
  { name: "火", color: "#ef5a3c" },
  { name: "土", color: "#e2b44a" },
  { name: "金", color: "#c9ced6" },
  { name: "水", color: "#4f8fe8" },
];
const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
// 2026년은 병오(丙午)년, 말의 해입니다.
const YEAR_BRANCH = "午";

function SealMark() {
  return (
    <>
      <rect x="3" y="3" width="42" height="42" rx="6" fill={SEAL} />
      <rect x="7" y="7" width="34" height="34" rx="3" fill="none" stroke="#fff" strokeWidth="1.5" />
      <text x="24" y="30" textAnchor="middle" fontSize="19" fontWeight="800" fill="#fff">
        결
      </text>
      <text x="24" y="39" textAnchor="middle" fontSize="7" fontWeight="800" letterSpacing="1.5" fill="#fff">
        AI
      </text>
    </>
  );
}

// 열두 로봇이 가운데 홀로그램을 둘러싼 자리입니다. 왼쪽 여섯은 오른쪽을, 오른쪽 여섯은 왼쪽을 봅니다.
// cx는 로봇 가운데, ground는 발이 닿는 높이, scale은 크기입니다. 뒤로 갈수록 작고 높게 앉습니다.
const GATHERING = [
  { branch: "子", cx: 30, ground: 122, scale: 0.32 },
  { branch: "丑", cx: 80, ground: 122, scale: 0.32 },
  { branch: "寅", cx: 28, ground: 182, scale: 0.38 },
  { branch: "卯", cx: 82, ground: 182, scale: 0.38 },
  { branch: "辰", cx: 30, ground: 246, scale: 0.44 },
  { branch: "巳", cx: 88, ground: 246, scale: 0.44 },
  { branch: "午", cx: 232, ground: 246, scale: 0.44 },
  { branch: "未", cx: 290, ground: 246, scale: 0.44 },
  { branch: "申", cx: 238, ground: 182, scale: 0.38 },
  { branch: "酉", cx: 292, ground: 182, scale: 0.38 },
  { branch: "戌", cx: 240, ground: 122, scale: 0.32 },
  { branch: "亥", cx: 290, ground: 122, scale: 0.32 },
].map((seat) => {
  const flip = seat.cx > 160;
  const x = seat.cx - (ROBOT_WIDTH / 2) * seat.scale;
  const y = seat.ground - ROBOT_GROUND * seat.scale;
  const [eyeX, eyeY] = robotEye(seat.branch);
  const eye: [number, number] = [x + (flip ? ROBOT_WIDTH - eyeX : eyeX) * seat.scale, y + eyeY * seat.scale];
  return { ...seat, flip, x, y, eye };
});
const PANEL = { x: 112, y: 54, width: 96, height: 120 };

// 그림 뒤에 깔리는 점 격자와 바닥선입니다. 같은 화면에 여러 번 쓰이므로 id를 따로 받습니다.
function Backdrop({ id, width, height, floor }: { id: string; width: number; height: number; floor: number }) {
  return (
    <>
      <defs>
        <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill={LINE} opacity="0.14" />
        </pattern>
      </defs>
      <rect width={width} height={height} fill={`url(#${id})`} />
      <line x1="0" x2={width} y1={floor} y2={floor} stroke={SIGNAL} strokeOpacity="0.25" />
    </>
  );
}

function ElementDots() {
  return (
    <ul aria-label="오행" className="flex gap-1.5">
      {FIVE_ELEMENTS.map((element) => (
        <li
          key={element.name}
          title={element.name}
          className="flex size-6 items-center justify-center rounded-full text-[11px] font-bold text-white"
          style={{ background: element.color }}
        >
          {element.name}
        </li>
      ))}
    </ul>
  );
}

function PillarBoxes({ x, y, width, height, gap }: { x: number; y: number; width: number; height: number; gap: number }) {
  return (
    <>
      {["甲子", "乙丑", "丙寅", "丁卯"].map((pillar, index) => (
        <g key={pillar} transform={`translate(${x + index * (width + gap)} ${y})`}>
          <rect width={width} height={height} rx={3} fill="none" stroke={SIGNAL} strokeWidth={1.2} />
          <text x={width / 2} y={height * 0.42} textAnchor="middle" fontSize={height * 0.3} fill={LINE}>
            {pillar[0]}
          </text>
          <text x={width / 2} y={height * 0.84} textAnchor="middle" fontSize={height * 0.3} fill={LINE}>
            {pillar[1]}
          </text>
        </g>
      ))}
    </>
  );
}

// 카드 홀로그램 패널(x 196, y 26, 112×100) 안에 띄우는 내용입니다.
const HOLOGRAMS: Record<string, ReactNode> = {
  four_pillars: <PillarBoxes x={202} y={50} width={22} height={44} gap={4} />,
  personality: (
    <>
      {Array.from({ length: 9 }, (_, index) => (
        <circle
          key={index}
          cx={226 + (index % 3) * 26}
          cy={58 + Math.floor(index / 3) * 20}
          r={index === 4 ? 7 : 5}
          fill={index === 4 ? SEAL : "none"}
          stroke={SIGNAL}
          strokeWidth={1.4}
        />
      ))}
    </>
  ),
  tarot: (
    <>
      {[-12, 0, 12].map((angle, index) => (
        <g key={angle} transform={`rotate(${angle} 252 110)`}>
          <rect x={238} y={48} width={28} height={46} rx={3} fill={CANVAS} stroke={SIGNAL} strokeWidth={1.4} />
          {index === 1 ? (
            <path d="M252 60 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3Z" fill={SEAL} />
          ) : (
            <circle cx={252} cy={71} r={6} fill="none" stroke={LINE} strokeWidth={1.2} />
          )}
        </g>
      ))}
    </>
  ),
  compatibility: (
    <>
      <circle cx={238} cy={78} r={22} fill="none" stroke={SIGNAL} strokeWidth={1.4} />
      <circle cx={266} cy={78} r={22} fill="none" stroke={SIGNAL} strokeWidth={1.4} />
      <path d="M252 88 c-8 -6 -9 -14 -3 -16 c2 -1 3 0 3 2 c0 -2 1 -3 3 -2 c6 2 5 10 -3 16Z" fill={SEAL} />
    </>
  ),
  dream: (
    <>
      <path d="M262 52 a22 22 0 1 0 18 34 a18 18 0 1 1 -18 -34Z" fill={LINE} />
      <text x={214} y={70} fontSize={16} fontWeight={700} fill={SIGNAL}>
        Z
      </text>
      <text x={230} y={58} fontSize={11} fontWeight={700} fill={SIGNAL}>
        z
      </text>
    </>
  ),
  numerology: (
    <>
      <text x={252} y={58} textAnchor="middle" fontSize={11} fill={LINE} fontFamily="monospace">
        2001·02·01
      </text>
      <text x={252} y={72} textAnchor="middle" fontSize={9} fill={SIGNAL} fontFamily="monospace">
        2+0+0+1+0+2+0+1
      </text>
      <text x={252} y={108} textAnchor="middle" fontSize={30} fontWeight={800} fill={SEAL}>
        6
      </text>
    </>
  ),
  constellation: (
    <>
      <polyline points="214,96 230,64 250,78 268,54 290,70" fill="none" stroke={SIGNAL} strokeWidth={1.4} />
      {[[214, 96], [230, 64], [250, 78], [268, 54], [290, 70]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={3} fill={LINE} />
      ))}
    </>
  ),
  career: (
    <>
      <path d="M252 116 V88 M252 88 L222 56 M252 88 L282 56 M252 88 V52" stroke={SIGNAL} strokeWidth={1.4} fill="none" />
      {[[222, 56], [252, 52], [282, 56]].map(([x, y]) => (
        <rect key={x} x={x - 7} y={y - 7} width={14} height={14} rx={3} fill={x === 252 ? SEAL : CANVAS} stroke={LINE} strokeWidth={1.2} />
      ))}
    </>
  ),
  ai_explore: (
    <>
      <rect x={206} y={48} width={64} height={26} rx={8} fill="none" stroke={SIGNAL} strokeWidth={1.4} />
      <line x1={216} y1={58} x2={256} y2={58} stroke={LINE} strokeWidth={1.4} />
      <line x1={216} y1={65} x2={242} y2={65} stroke={LINE} strokeWidth={1.4} />
      <rect x={236} y={84} width={64} height={26} rx={8} fill={SIGNAL} fillOpacity={0.85} />
      {[256, 268, 280].map((x) => (
        <circle key={x} cx={x} cy={97} r={2.4} fill={CANVAS} />
      ))}
    </>
  ),
};

const EXPLORATIONS = [
  { id: "four_pillars", branch: "寅", robot: "호랑이봇", title: "사주팔자", description: "생년월일시로 네 기둥과 오행 읽기", ready: true },
  { id: "personality", branch: "申", robot: "원숭이봇", title: "성격 유형", description: "질문에 답하며 나의 결 분류하기", ready: false },
  { id: "tarot", branch: "巳", robot: "뱀봇", title: "AI 타로", description: "카드를 뽑고 상징 풀어 보기", ready: false },
  { id: "compatibility", branch: "卯", robot: "토끼봇", title: "궁합", description: "두 사람의 오행이 어울리는 방식", ready: false },
  { id: "dream", branch: "亥", robot: "돼지봇", title: "꿈 해몽", description: "꿈 이야기를 자연어로 해석하기", ready: false },
  { id: "numerology", branch: "子", robot: "쥐봇", title: "수비학", description: "생년월일을 숫자 하나로 줄이기", ready: false },
  { id: "constellation", branch: "辰", robot: "용봇", title: "별자리", description: "생일로 보는 서양 별자리", ready: false },
  { id: "career", branch: "午", robot: "말봇", title: "직업 결", description: "흥미와 기질로 맞는 길 찾기", ready: false },
  { id: "ai_explore", branch: "酉", robot: "닭봇", title: "AI 대화 탐색", description: "대화를 나누며 나를 알아가기", ready: false },
];

const CARD_ROBOT = { x: 14, y: 42, scale: 1.15 };

function toCanvas(robot: { x: number; y: number; scale: number }, branch: string): [number, number] {
  const [eyeX, eyeY] = robotEye(branch);
  return [robot.x + eyeX * robot.scale, robot.y + eyeY * robot.scale];
}

export function SajuIdentity() {
  return (
    <section
      aria-labelledby="saju-identity-title"
      className="overflow-hidden rounded-2xl border shadow-sm md:grid md:grid-cols-[1.1fr_1fr]"
    >
      <div className="relative flex min-h-64 items-center justify-center" style={{ background: CANVAS }}>
        <svg viewBox="0 0 320 280" aria-hidden="true" className="h-full max-h-80 w-full">
          <Backdrop id="saju-hero-grid" width={320} height={280} floor={247} />
          {BRANCHES.map((branch, index) => (
            <text
              key={branch}
              x={22 + index * 25}
              y={26}
              textAnchor="middle"
              fontSize={13}
              fontWeight={branch === YEAR_BRANCH ? 800 : 500}
              fill={branch === YEAR_BRANCH ? SIGNAL : LINE}
              opacity={branch === YEAR_BRANCH ? 1 : 0.45}
            >
              {branch}
            </text>
          ))}
          <rect x={22 + 6 * 25 - 9} y={31} width={18} height={2} rx={1} fill={SIGNAL} />
          <text x={300} y={46} textAnchor="end" fontSize={9} fontFamily="monospace" fill={SIGNAL}>
            2026 · 丙午年
          </text>
          {/* 열두 로봇의 시선이 모두 가운데 사주 홀로그램으로 모입니다. */}
          {GATHERING.map((seat) => (
            <line
              key={seat.branch}
              x1={seat.eye[0]}
              y1={seat.eye[1]}
              x2={seat.flip ? PANEL.x + PANEL.width : PANEL.x}
              y2={Math.min(Math.max(seat.eye[1], PANEL.y + 10), PANEL.y + PANEL.height - 10)}
              stroke={SIGNAL}
              strokeOpacity={0.3}
              strokeDasharray="2 3"
            />
          ))}
          <polygon points="140,236 180,236 208,174 112,174" fill={SIGNAL} opacity={0.1} />
          <rect
            x={PANEL.x}
            y={PANEL.y}
            width={PANEL.width}
            height={PANEL.height}
            rx={6}
            fill={SIGNAL}
            fillOpacity={0.08}
            stroke={SIGNAL}
            strokeOpacity={0.65}
            strokeDasharray="4 3"
          />
          <text x={160} y={68} textAnchor="middle" fontSize={8} fontFamily="monospace" fill={SIGNAL}>
            四柱八字 · ANALYZING
          </text>
          <PillarBoxes x={118} y={76} width={19} height={40} gap={4} />
          {FIVE_ELEMENTS.map((element, index) => (
            <g key={element.name}>
              <text x={118} y={133 + index * 8} fontSize={6.5} fill={element.color}>
                {element.name}
              </text>
              <rect x={128} y={128 + index * 8} width={[60, 34, 48, 22, 40][index]} height={4} rx={2} fill={element.color} />
            </g>
          ))}
          <ellipse cx={160} cy={240} rx={34} ry={7} fill="#1c2438" stroke={SIGNAL} strokeOpacity={0.7} />
          <ellipse cx={160} cy={237} rx={22} ry={4} fill={SIGNAL} opacity={0.5} />
          {GATHERING.map((seat) => (
            <g key={seat.branch}>
              <ellipse
                cx={seat.cx}
                cy={seat.ground + 1}
                rx={ROBOT_WIDTH * seat.scale * 0.45}
                ry={3}
                fill={seat.branch === YEAR_BRANCH ? SIGNAL : "#000"}
                opacity={seat.branch === YEAR_BRANCH ? 0.6 : 0.35}
              />
              <RobotAnimal
                branch={seat.branch}
                x={seat.x}
                y={seat.y}
                scale={seat.scale}
                flip={seat.flip}
                ledColor={FIVE_ELEMENTS[BRANCHES.indexOf(seat.branch) % FIVE_ELEMENTS.length].color}
              />
            </g>
          ))}
          <svg x={149} y={252} width={22} height={22} viewBox="0 0 48 48">
            <SealMark />
          </svg>
        </svg>
      </div>
      <div className="flex flex-col gap-3 bg-card p-5 text-card-foreground sm:p-6">
        <p className="text-xs text-muted-foreground">
          <b className="text-foreground">규칙 기반 AI</b> · 실습 프로젝트 02
        </p>
        <h1 id="saju-identity-title" className="text-2xl font-black leading-tight">
          결 AI{" "}
          <span className="font-mono text-sm font-bold tracking-[0.2em] text-sky-600 dark:text-sky-300">
            GYEOL.AI
          </span>
        </h1>
        <p className="text-lg font-bold">열두 동물 로봇이 둘러앉아 읽는 나의 결</p>
        <p className="text-sm leading-6 text-muted-foreground">
          십이간지 동물들이 AI 로봇이 되어 한자리에 모여 사주를 봅니다. 규칙 기반 엔진이 생년월일시를 네 기둥과
          오행 데이터로 바꾸면, 로봇마다 맡은 영역에서 성격·관계·진로까지 나의 결을 읽어 갑니다.
        </p>
        <ElementDots />
        <ul className="flex flex-wrap gap-1.5">
          {["Rule Engine", "만세력 계산", "오행 벡터", "십이간지 로봇"].map((tag) => (
            <li key={tag} className="rounded-md bg-muted px-2 py-1 font-mono text-xs">
              {tag}
            </li>
          ))}
        </ul>
        <Link
          href={SAJU_FOUR_PILLARS_PATH}
          className="mt-auto inline-flex items-center gap-1.5 self-start text-sm font-bold underline underline-offset-4"
        >
          호랑이봇에게 사주 보기
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </section>
  );
}

export function SajuExplorations() {
  return (
    <section aria-labelledby="saju-explore-title" className="mt-10">
      <p className="font-mono text-xs font-bold tracking-[0.2em] text-sky-600 dark:text-sky-300">
        EXPLORE · {EXPLORATIONS.length} ROBOTS
      </p>
      <h2 id="saju-explore-title" className="mt-1 text-2xl font-black">
        나의 결 탐색
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        탐색마다 담당 로봇이 있습니다. 호랑이봇의 사주팔자부터 시작해 하나씩 깨워 갑니다.
      </p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {EXPLORATIONS.map((item, index) => (
          <li
            key={item.id}
            className="overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm"
          >
            <svg viewBox="0 0 320 150" aria-hidden="true" className="block w-full" style={{ background: CANVAS }}>
              <Backdrop
                id={`saju-grid-${item.id}`}
                width={320}
                height={150}
                floor={CARD_ROBOT.y + 84 * CARD_ROBOT.scale}
              />
              <Hologram eye={toCanvas(CARD_ROBOT, item.branch)} x={196} y={26} width={112} height={100}>
                <text x={204} y={40} fontSize={9} fontFamily="monospace" fill={SIGNAL}>
                  {item.branch} · {item.robot}
                </text>
                {HOLOGRAMS[item.id]}
              </Hologram>
              <RobotAnimal
                branch={item.branch}
                {...CARD_ROBOT}
                ledColor={FIVE_ELEMENTS[index % FIVE_ELEMENTS.length].color}
              />
            </svg>
            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold">{item.title}</h3>
                {item.ready ? (
                  <Link
                    href={SAJU_FOUR_PILLARS_PATH}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold text-white"
                    style={{ background: SEAL }}
                  >
                    시작하기
                    <ArrowUpRight aria-hidden="true" className="size-3" />
                  </Link>
                ) : (
                  <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                    준비 중
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
