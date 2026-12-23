import type { ReactNode } from "react";

// 십이간지 동물 로봇을 120×90 칸 안에 그립니다. 모두 오른쪽을 보고, 땅은 y=84입니다.
export const ROBOT_CANVAS = "#1b1026";
export const ROBOT_LINE = "#e9e1cf";
export const ROBOT_SIGNAL = "#cdb4f6";
export const ROBOT_SEAL = "#b8433a";
const METAL = "#33214a";
const METAL_DARK = "#241634";
export const ROBOT_WIDTH = 120;
export const ROBOT_GROUND = 84;
const GROUND = ROBOT_GROUND;

type Point = [number, number];

type QuadrupedSpec = {
  bodyY: number;
  bodyW: number;
  bodyH: number;
  headW: number;
  headH: number;
  neckUp: number;
  snout: number;
  ears: "pointed" | "round" | "long" | "floppy" | "small";
  tail: "up_long" | "long_thin" | "tuft" | "puff" | "long_down" | "short" | "up" | "curl";
  horns?: "ox" | "curl";
  stripes?: boolean;
  mane?: boolean;
  fluffy?: boolean;
  snoutDisk?: boolean;
};

const BODY_X = 20;

const QUADRUPEDS: Record<string, QuadrupedSpec> = {
  子: { bodyY: 56, bodyW: 46, bodyH: 18, headW: 20, headH: 16, neckUp: -8, snout: 10, ears: "round", tail: "long_thin" },
  丑: { bodyY: 38, bodyW: 62, bodyH: 28, headW: 26, headH: 22, neckUp: -4, snout: 6, ears: "small", tail: "tuft", horns: "ox" },
  寅: { bodyY: 40, bodyW: 58, bodyH: 22, headW: 26, headH: 20, neckUp: 2, snout: 6, ears: "pointed", tail: "up_long", stripes: true },
  卯: { bodyY: 50, bodyW: 40, bodyH: 24, headW: 22, headH: 18, neckUp: 4, snout: 3, ears: "long", tail: "puff" },
  午: { bodyY: 34, bodyW: 56, bodyH: 22, headW: 24, headH: 16, neckUp: 16, snout: 10, ears: "pointed", tail: "long_down", mane: true },
  未: { bodyY: 40, bodyW: 54, bodyH: 26, headW: 22, headH: 18, neckUp: 0, snout: 4, ears: "small", tail: "short", horns: "curl", fluffy: true },
  戌: { bodyY: 42, bodyW: 52, bodyH: 22, headW: 24, headH: 18, neckUp: 6, snout: 8, ears: "floppy", tail: "up" },
  亥: { bodyY: 46, bodyW: 58, bodyH: 28, headW: 26, headH: 22, neckUp: -6, snout: 5, ears: "small", tail: "curl", snoutDisk: true },
};

function quadrupedHead(spec: QuadrupedSpec) {
  const front = BODY_X + spec.bodyW;
  const headX = front - 6;
  const headY = spec.bodyY - spec.neckUp - spec.headH + 6;
  return { front, headX, headY };
}

// 시선을 홀로그램으로 이을 때 쓰는 눈(바이저) 위치입니다.
export function robotEye(branch: string): Point {
  const spec = QUADRUPEDS[branch];
  if (spec) {
    const { headX, headY } = quadrupedHead(spec);
    return [headX + spec.headW - 8, headY + 6];
  }
  const special: Record<string, Point> = { 巳: [88, 24], 辰: [92, 27], 酉: [77, 20], 申: [66, 27] };
  return special[branch] ?? [60, 40];
}

function Visor({ x, y, width = 10 }: { x: number; y: number; width?: number }) {
  return (
    <>
      <rect x={x - 2} y={y - 2} width={width + 4} height={8} rx={4} fill={ROBOT_SIGNAL} opacity={0.3} />
      <rect x={x} y={y} width={width} height={4} rx={2} fill={ROBOT_SIGNAL} />
    </>
  );
}

function Antenna({ x, y }: { x: number; y: number }) {
  return (
    <>
      <line x1={x} y1={y} x2={x - 3} y2={y - 9} stroke={ROBOT_LINE} strokeWidth={1.4} />
      <circle cx={x - 3} cy={y - 10} r={3.4} fill={ROBOT_SEAL} opacity={0.35} />
      <circle cx={x - 3} cy={y - 10} r={2} fill={ROBOT_SEAL} />
    </>
  );
}

const PLATE = { fill: METAL, stroke: ROBOT_LINE, strokeWidth: 1.5 } as const;

function Leg({ x, top, dark }: { x: number; top: number; dark?: boolean }) {
  const middle = (top + GROUND) / 2;
  return (
    <>
      <rect x={x} y={top} width={5} height={GROUND - top} rx={2} fill={dark ? METAL_DARK : METAL} stroke={ROBOT_LINE} strokeWidth={1.2} />
      <circle cx={x + 2.5} cy={middle} r={2.8} fill={METAL} stroke={ROBOT_LINE} strokeWidth={1} />
      <rect x={x - 1} y={GROUND - 2} width={7} height={3} rx={1.5} fill={ROBOT_LINE} />
    </>
  );
}

function Quadruped({ spec, ledColor }: { spec: QuadrupedSpec; ledColor: string }) {
  const { front, headX, headY } = quadrupedHead(spec);
  const { bodyY, bodyW, bodyH, headW, headH } = spec;
  const legTop = bodyY + bodyH - 4;
  const legXs = [BODY_X + 5, BODY_X + 15, front - 17, front - 7];

  const tails: Record<QuadrupedSpec["tail"], ReactNode> = {
    up_long: <path d={`M${BODY_X} ${bodyY + 5} Q${BODY_X - 14} ${bodyY - 2} ${BODY_X - 10} ${bodyY - 18}`} fill="none" stroke={ROBOT_LINE} strokeWidth={3} strokeLinecap="round" />,
    long_thin: <path d={`M${BODY_X} ${bodyY + 10} Q${BODY_X - 20} ${bodyY + 22} ${BODY_X - 18} ${bodyY - 6}`} fill="none" stroke={ROBOT_LINE} strokeWidth={1.6} strokeLinecap="round" />,
    tuft: (
      <>
        <line x1={BODY_X} y1={bodyY + 4} x2={BODY_X - 8} y2={bodyY + 22} stroke={ROBOT_LINE} strokeWidth={2} />
        <circle cx={BODY_X - 8} cy={bodyY + 24} r={3.2} fill={ROBOT_LINE} />
      </>
    ),
    puff: <circle cx={BODY_X} cy={bodyY + 8} r={6} fill={ROBOT_LINE} />,
    long_down: <path d={`M${BODY_X} ${bodyY + 3} Q${BODY_X - 12} ${bodyY + 10} ${BODY_X - 8} ${bodyY + 32}`} fill="none" stroke={ROBOT_LINE} strokeWidth={4} strokeLinecap="round" />,
    short: <rect x={BODY_X - 6} y={bodyY + 4} width={7} height={5} rx={2.5} fill={ROBOT_LINE} />,
    up: <path d={`M${BODY_X} ${bodyY + 3} Q${BODY_X - 8} ${bodyY - 6} ${BODY_X - 4} ${bodyY - 16}`} fill="none" stroke={ROBOT_LINE} strokeWidth={3} strokeLinecap="round" />,
    curl: <path d={`M${BODY_X} ${bodyY + 8} q-8 -2 -6 -8 q4 -2 4 4`} fill="none" stroke={ROBOT_LINE} strokeWidth={2} strokeLinecap="round" />,
  };

  const ears: Record<QuadrupedSpec["ears"], ReactNode> = {
    pointed: <polygon points={`${headX + 6},${headY + 1} ${headX + 10},${headY - 9} ${headX + 15},${headY + 1}`} {...PLATE} />,
    round: (
      <>
        <circle cx={headX + 7} cy={headY - 2} r={6.5} {...PLATE} />
        <circle cx={headX + 7} cy={headY - 2} r={3} fill={ROBOT_SEAL} />
      </>
    ),
    long: (
      <>
        <rect x={headX + 5} y={headY - 25} width={5} height={27} rx={2.5} {...PLATE} />
        <rect x={headX + 12} y={headY - 27} width={5} height={29} rx={2.5} {...PLATE} />
        <line x1={headX + 14.5} y1={headY - 22} x2={headX + 14.5} y2={headY - 6} stroke={ROBOT_SEAL} strokeWidth={1.4} />
      </>
    ),
    floppy: <rect x={headX + 3} y={headY + 2} width={7} height={15} rx={3.5} {...PLATE} />,
    small: <polygon points={`${headX + 4},${headY + 3} ${headX + 6},${headY - 4} ${headX + 11},${headY + 2}`} {...PLATE} />,
  };

  return (
    <>
      {tails[spec.tail]}
      <Leg x={legXs[1]} top={legTop} dark />
      <Leg x={legXs[3]} top={legTop} dark />
      <rect x={BODY_X} y={bodyY} width={bodyW} height={bodyH} rx={8} {...PLATE} />
      {spec.fluffy &&
        Array.from({ length: 5 }, (_, index) => (
          <circle key={index} cx={BODY_X + 8 + index * 10} cy={bodyY + 1} r={6} {...PLATE} />
        ))}
      <line x1={BODY_X + 6} x2={front - 6} y1={bodyY + bodyH * 0.6} y2={bodyY + bodyH * 0.6} stroke={ROBOT_LINE} strokeOpacity={0.35} />
      <circle cx={BODY_X + 5} cy={bodyY + 6} r={1.2} fill={ROBOT_LINE} />
      <circle cx={front - 14} cy={bodyY + bodyH * 0.35} r={2.6} fill={ledColor} />
      {spec.stripes &&
        [16, 24, 32].map((offset) => (
          <line key={offset} x1={BODY_X + offset} y1={bodyY + 1} x2={BODY_X + offset + 2} y2={bodyY + 9} stroke={ROBOT_SEAL} strokeWidth={2.5} strokeLinecap="round" />
        ))}
      <Leg x={legXs[0]} top={legTop} />
      <Leg x={legXs[2]} top={legTop} />
      <polygon
        points={`${front - 12},${bodyY + 4} ${front - 2},${bodyY + 4} ${headX + headW * 0.7},${headY + headH - 2} ${headX + 4},${headY + headH - 2}`}
        {...PLATE}
      />
      {spec.mane &&
        [0, 1, 2].map((index) => (
          <rect key={index} x={front - 12 + index * 4} y={headY + headH + 2 + index * 5} width={4} height={6} rx={2} fill={ROBOT_SEAL} />
        ))}
      {ears[spec.ears]}
      {spec.horns === "ox" && (
        <>
          <polyline points={`${headX + 8},${headY} ${headX + 4},${headY - 6} ${headX + 7},${headY - 12}`} fill="none" stroke={ROBOT_LINE} strokeWidth={3} strokeLinecap="round" />
          <polyline points={`${headX + 17},${headY} ${headX + 15},${headY - 7} ${headX + 19},${headY - 13}`} fill="none" stroke={ROBOT_LINE} strokeWidth={3} strokeLinecap="round" />
        </>
      )}
      <Antenna x={headX + 6} y={headY} />
      <rect x={headX} y={headY} width={headW} height={headH} rx={6} {...PLATE} />
      <rect x={headX + headW - 4} y={headY + headH * 0.45} width={spec.snout + 4} height={headH * 0.55} rx={3} {...PLATE} />
      {spec.snoutDisk && (
        <>
          <circle cx={headX + headW + spec.snout} cy={headY + headH * 0.72} r={5} {...PLATE} />
          <circle cx={headX + headW + spec.snout - 1.5} cy={headY + headH * 0.72} r={1} fill={ROBOT_LINE} />
          <circle cx={headX + headW + spec.snout + 1.5} cy={headY + headH * 0.72} r={1} fill={ROBOT_LINE} />
        </>
      )}
      {spec.horns === "curl" && (
        <>
          <circle cx={headX + 7} cy={headY + 7} r={7} fill="none" stroke={ROBOT_LINE} strokeWidth={2.5} />
          <circle cx={headX + 7} cy={headY + 7} r={2.5} fill={ROBOT_LINE} />
        </>
      )}
      <Visor x={headX + headW - 13} y={headY + 4} />
    </>
  );
}

function Snake({ ledColor }: { ledColor: string }) {
  const segments: Point[] = [[14, 74], [25, 78], [38, 77], [49, 70], [50, 59], [41, 51], [35, 41], [41, 31], [54, 26], [68, 27]];
  return (
    <>
      {segments.map(([x, y], index) => (
        <circle key={index} cx={x} cy={y} r={3.5 + index * 0.45} {...PLATE} />
      ))}
      <circle cx={54} cy={26} r={2.2} fill={ledColor} />
      <line x1={96} y1={28} x2={103} y2={25} stroke={ROBOT_SEAL} strokeWidth={1.4} />
      <line x1={96} y1={28} x2={103} y2={31} stroke={ROBOT_SEAL} strokeWidth={1.4} />
      <Antenna x={76} y={18} />
      <rect x={70} y={18} width={26} height={16} rx={6} {...PLATE} />
      <Visor x={84} y={22} width={9} />
    </>
  );
}

function Dragon({ ledColor }: { ledColor: string }) {
  const segments: Point[] = [[8, 64], [18, 57], [29, 60], [40, 66], [52, 64], [61, 56], [67, 46], [73, 38]];
  return (
    <>
      <rect x={37} y={66} width={5} height={GROUND - 66} rx={2} {...PLATE} />
      <rect x={60} y={58} width={5} height={GROUND - 58} rx={2} {...PLATE} />
      {segments.map(([x, y], index) => {
        const radius = 4 + index * 0.6;
        return (
          <g key={index}>
            <polygon points={`${x - 3},${y - radius + 1} ${x},${y - radius - 6} ${x + 3},${y - radius + 1}`} fill={ROBOT_SEAL} />
            <circle cx={x} cy={y} r={radius} {...PLATE} />
          </g>
        );
      })}
      <circle cx={61} cy={56} r={2.4} fill={ledColor} />
      <line x1={80} y1={22} x2={76} y2={8} stroke={ROBOT_LINE} strokeWidth={2.5} strokeLinecap="round" />
      <line x1={86} y1={22} x2={88} y2={8} stroke={ROBOT_LINE} strokeWidth={2.5} strokeLinecap="round" />
      <rect x={74} y={21} width={26} height={18} rx={6} {...PLATE} />
      <rect x={96} y={29} width={12} height={10} rx={3} {...PLATE} />
      <path d="M108 33 q8 2 10 -6" fill="none" stroke={ROBOT_SIGNAL} strokeWidth={1.2} />
      <Visor x={88} y={25} width={9} />
    </>
  );
}

function Rooster({ ledColor }: { ledColor: string }) {
  return (
    <>
      <path d="M38 46 L18 22 L27 20 L42 42Z" {...PLATE} />
      <path d="M37 52 L12 38 L18 32 L40 48Z" {...PLATE} />
      <path d="M38 44 L30 14 L38 14 L45 40Z" fill={ROBOT_SEAL} stroke={ROBOT_LINE} strokeWidth={1.2} />
      <line x1={48} y1={70} x2={46} y2={GROUND} stroke={ROBOT_LINE} strokeWidth={2.5} />
      <line x1={60} y1={70} x2={62} y2={GROUND} stroke={ROBOT_LINE} strokeWidth={2.5} />
      <rect x={42} y={GROUND - 1} width={8} height={2.5} rx={1.2} fill={ROBOT_LINE} />
      <rect x={59} y={GROUND - 1} width={8} height={2.5} rx={1.2} fill={ROBOT_LINE} />
      <rect x={34} y={40} width={40} height={32} rx={14} {...PLATE} />
      <path d="M42 54 q12 10 24 0" fill="none" stroke={ROBOT_LINE} strokeOpacity={0.4} />
      <circle cx={64} cy={50} r={2.6} fill={ledColor} />
      <rect x={62} y={28} width={12} height={18} rx={4} {...PLATE} />
      {[[64, 12], [70, 9], [76, 11]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={3.6} fill={ROBOT_SEAL} />
      ))}
      <rect x={61} y={12} width={22} height={18} rx={6} {...PLATE} />
      <polygon points="83,18 92,22 83,25" fill={ROBOT_LINE} />
      <circle cx={80} cy={31} r={2.6} fill={ROBOT_SEAL} />
      <Visor x={72} y={16} width={8} />
    </>
  );
}

function Monkey({ ledColor }: { ledColor: string }) {
  return (
    <>
      <path d="M50 74 C30 80 20 66 26 55 C30 47 40 50 36 57" fill="none" stroke={ROBOT_LINE} strokeWidth={3} strokeLinecap="round" />
      <rect x={46} y={42} width={28} height={30} rx={10} {...PLATE} />
      <circle cx={60} cy={54} r={2.6} fill={ledColor} />
      <rect x={44} y={70} width={13} height={GROUND - 70} rx={4} {...PLATE} />
      <rect x={61} y={70} width={13} height={GROUND - 70} rx={4} {...PLATE} />
      <polyline points="70,50 82,48 88,38" fill="none" stroke={ROBOT_LINE} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={89} cy={36} r={3.4} fill={METAL} stroke={ROBOT_LINE} strokeWidth={1.2} />
      <circle cx={42} cy={27} r={5.5} {...PLATE} />
      <circle cx={42} cy={27} r={2.4} fill={ROBOT_SEAL} />
      <Antenna x={54} y={14} />
      <rect x={44} y={14} width={30} height={26} rx={10} {...PLATE} />
      <rect x={52} y={21} width={21} height={15} rx={5} fill={ROBOT_CANVAS} stroke={ROBOT_LINE} strokeWidth={1} />
      <Visor x={60} y={25} width={10} />
    </>
  );
}

export function RobotAnimal({
  branch,
  x,
  y,
  scale,
  ledColor = ROBOT_SIGNAL,
  flip = false,
}: {
  branch: string;
  x: number;
  y: number;
  scale: number;
  ledColor?: string;
  // true면 왼쪽을 보도록 좌우를 뒤집습니다.
  flip?: boolean;
}) {
  const spec = QUADRUPEDS[branch];
  const specials: Record<string, ReactNode> = {
    巳: <Snake ledColor={ledColor} />,
    辰: <Dragon ledColor={ledColor} />,
    酉: <Rooster ledColor={ledColor} />,
    申: <Monkey ledColor={ledColor} />,
  };
  return (
    <g
      transform={
        flip ? `translate(${x + ROBOT_WIDTH * scale} ${y}) scale(${-scale} ${scale})` : `translate(${x} ${y}) scale(${scale})`
      }
    >
      {spec ? <Quadruped spec={spec} ledColor={ledColor} /> : specials[branch]}
    </g>
  );
}

// 로봇 눈에서 홀로그램 패널까지 빛을 쏘고, 패널 안에 내용을 띄웁니다.
export function Hologram({
  eye,
  x,
  y,
  width,
  height,
  children,
}: {
  eye: Point;
  x: number;
  y: number;
  width: number;
  height: number;
  children: ReactNode;
}) {
  return (
    <>
      <polygon points={`${eye[0]},${eye[1]} ${x},${y} ${x},${y + height}`} fill={ROBOT_SIGNAL} opacity={0.1} />
      <rect x={x} y={y} width={width} height={height} rx={6} fill={ROBOT_SIGNAL} fillOpacity={0.07} stroke={ROBOT_SIGNAL} strokeOpacity={0.6} strokeDasharray="4 3" />
      {children}
    </>
  );
}
