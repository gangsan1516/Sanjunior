import type { KeyboardEvent } from "react";

export const OUTLINE = "#8a97b4";

export type RobotLook =
  | "chef" | "cook" | "baker" | "dishwasher" | "fortune" | "server" | "mail" | "sommelier"
  | "manager" | "host" | "pianist" | "secretary" | "boss"
  | "ribbon" | "beret" | "glasses" | "fedora" | "bun" | "cap";

const APRON_LOOKS: RobotLook[] = ["chef", "cook", "baker", "dishwasher"];
const SUIT_LOOKS: RobotLook[] = ["server", "sommelier", "manager", "host", "pianist", "secretary", "boss"];

function ChefHat({ height }: { height: number }) {
  return (
    <>
      {[[-9, -5], [0, -9], [9, -5]].map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={-80 - height + cy} r={8} fill="#fff" stroke={OUTLINE} />
      ))}
      <rect x={-13} y={-80 - height} width={26} height={height} rx={3} fill="#fff" stroke={OUTLINE} />
      <rect x={-12} y={-80 - height} width={24} height={6} fill="#fff" />
    </>
  );
}

function Antenna({ accent }: { accent: string }) {
  return (
    <>
      <line y1={-81} y2={-89} stroke={OUTLINE} strokeWidth={2} />
      <circle cy={-91} r={4} fill={accent} />
    </>
  );
}

// 몸 앞쪽의 옷입니다. 요리사는 앞치마, 홀 직원은 정장입니다.
function Outfit({ look, accent }: { look: RobotLook; accent: string }) {
  if (APRON_LOOKS.includes(look)) {
    return (
      <>
        <path d="M-13 -38 H13 V-18 Q0 -12 -13 -18 Z" fill={look === "chef" ? "#fff" : accent} stroke={OUTLINE} opacity={0.95} />
        <polygon points="-10,-46 10,-46 0,-37" fill={accent} />
      </>
    );
  }
  if (SUIT_LOOKS.includes(look)) {
    const suit = look === "boss" ? "#1e3a5f" : "#33395a";
    return (
      <>
        <path d="M-15 -45 L-5 -45 L0 -29 L5 -45 L15 -45 L15 -18 L-15 -18 Z" fill={suit} />
        {look === "boss" ? (
          <path d="M-3 -45 H3 L2 -40 L4 -28 L0 -23 L-4 -28 L-2 -40 Z" fill="#dc2626" />
        ) : (
          <>
            <polygon points="-7,-46 0,-42 -7,-38" fill={accent} />
            <polygon points="7,-46 0,-42 7,-38" fill={accent} />
          </>
        )}
      </>
    );
  }
  if (look === "mail") {
    return (
      <>
        <rect x={-12} y={-38} width={24} height={15} rx={3} fill={accent} />
        <text y={-27} textAnchor="middle" fontSize={8} fontWeight={700} fill="#fff">
          AI
        </text>
      </>
    );
  }
  if (look === "fortune") return <path d="M-14 -40 H14 V-17 Q0 -11 -14 -17 Z" fill={accent} opacity={0.9} />;
  return null;
}

function Headwear({ look, accent }: { look: RobotLook; accent: string }) {
  switch (look) {
    case "chef":
      return <ChefHat height={18} />;
    case "cook":
    case "baker":
      return <ChefHat height={9} />;
    case "dishwasher":
      return <path d="M-22 -68 Q-20 -86 0 -86 Q20 -86 22 -68 Q0 -76 -22 -68 Z" fill={accent} stroke={OUTLINE} />;
    case "fortune":
      return (
        <>
          <polygon points="-19,-80 19,-80 3,-108" fill={accent} stroke="#3730a3" strokeLinejoin="round" />
          <ellipse cy={-80} rx={24} ry={4.5} fill="#4338ca" />
          <text x={2} y={-88} textAnchor="middle" fontSize={10} fill="#fde68a">
            ★
          </text>
        </>
      );
    case "mail":
      return (
        <>
          <Antenna accent={accent} />
          <path d="M-22 -66 Q0 -96 22 -66" fill="none" stroke="#33395a" strokeWidth={3} />
          <path d="M-22 -60 Q-22 -52 -12 -52" fill="none" stroke="#33395a" strokeWidth={2} />
        </>
      );
    case "boss":
      return <path d="M-15 -79 L-17 -99 L-7 -90 L0 -103 L7 -90 L17 -99 L15 -79 Z" fill="#fbbf24" stroke="#b45309" strokeLinejoin="round" />;
    case "host":
      return (
        <>
          <rect x={-13} y={-93} width={26} height={12} rx={3} fill={accent} stroke={OUTLINE} />
          <line x1={-13} y1={-84} x2={13} y2={-84} stroke="#fde68a" strokeWidth={2} />
        </>
      );
    case "ribbon":
      return (
        <g fill={accent} stroke={OUTLINE} strokeLinejoin="round">
          <polygon points="0,-83 -15,-93 -15,-75" />
          <polygon points="0,-83 15,-93 15,-75" />
          <circle cy={-84} r={4} />
        </g>
      );
    case "beret":
      return <path d="M-22 -77 Q-24 -94 2 -92 Q26 -91 20 -77 Q0 -83 -22 -77 Z" fill={accent} stroke={OUTLINE} />;
    case "glasses":
      return (
        <g fill="none" stroke="#fbbf24" strokeWidth={2}>
          <circle cx={-8} cy={-65} r={7} />
          <circle cx={8} cy={-65} r={7} />
        </g>
      );
    case "fedora":
      return (
        <>
          <path d="M-14 -80 Q-13 -97 0 -92 Q13 -97 14 -80 Z" fill={accent} stroke={OUTLINE} />
          <ellipse cy={-80} rx={26} ry={4.5} fill={accent} stroke={OUTLINE} />
        </>
      );
    case "bun":
      return (
        <>
          <circle cy={-89} r={9} fill={accent} stroke={OUTLINE} />
          <path d="M-22 -69 Q-20 -84 0 -84 Q20 -84 22 -69 Q0 -78 -22 -69 Z" fill={accent} stroke={OUTLINE} />
        </>
      );
    case "cap":
      return <path d="M-20 -76 Q-18 -94 0 -94 Q18 -94 20 -78 L33 -76 L31 -72 H-20 Z" fill={accent} stroke={OUTLINE} />;
    default:
      return <Antenna accent={accent} />;
  }
}

// 오른손에 든 물건입니다.
function HandItem({ look, accent }: { look: RobotLook; accent: string }) {
  if (look === "chef" || look === "cook") {
    return (
      <>
        <line x1={22} y1={-24} x2={34} y2={-34} stroke="#6b5b4b" strokeWidth={3} strokeLinecap="round" />
        <ellipse cx={41} cy={-36} rx={10} ry={4} fill="#3b3f52" />
      </>
    );
  }
  if (look === "server") {
    return (
      <>
        <ellipse cx={24} cy={-47} rx={17} ry={5} fill="#cbd5e1" stroke={OUTLINE} />
        <path d="M14 -48 Q24 -65 34 -48 Z" fill="#e2e8f0" stroke={OUTLINE} />
        <circle cx={24} cy={-59} r={2} fill={accent} />
      </>
    );
  }
  if (look === "sommelier") {
    return <path d="M19 -22 V-38 L21.5 -43 V-52 H26.5 V-43 L29 -38 V-22 Z" fill="#7f1d1d" stroke="#450a0a" />;
  }
  if (look === "manager" || look === "secretary") {
    return (
      <g transform="rotate(8 24 -30)">
        <rect x={15} y={-42} width={18} height={23} rx={2} fill="#fff7ed" stroke="#b45309" />
        <path d="M18 -36 H30 M18 -31 H30 M18 -26 H26" stroke="#94a3b8" strokeWidth={1.5} />
      </g>
    );
  }
  return null;
}

const HAND_MOTION: Partial<Record<RobotLook, string>> = {
  chef: "ar-stir",
  cook: "ar-stir",
  baker: "ar-type",
  dishwasher: "ar-scrub",
  mail: "ar-type",
  pianist: "ar-type",
};

function textWidth(text = ""): number {
  return [...text].reduce((sum, letter) => sum + (/[\x20-\x7e]/.test(letter) ? 7 : 13), 20);
}

export function RestaurantRobot({
  look,
  accent,
  label,
  role,
  body = "#fff",
  smiling = false,
  badge = 0,
  onSelect,
  selectLabel,
}: {
  look: RobotLook;
  accent: string;
  label?: string;
  role?: string;
  body?: string;
  smiling?: boolean;
  badge?: number;
  onSelect?: () => void;
  selectLabel?: string;
}) {
  function handleKey(event: KeyboardEvent<SVGGElement>) {
    if (onSelect && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      onSelect();
    }
  }
  const labelWidth = Math.max(textWidth(label), textWidth(role));
  // 역할이 있으면 이름표를 위로 늘려 두 줄로 적습니다.
  const roleHeight = role ? 16 : 0;
  const badgeText = badge > 99 ? "99+" : String(badge);
  return (
    <g
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      aria-label={onSelect ? `${label}${badge > 0 ? `, 새 문의 메일 ${badge}건` : ""}, ${selectLabel}` : undefined}
      className={onSelect ? "ar-action cursor-pointer outline-none" : undefined}
      onClick={onSelect}
      onKeyDown={onSelect ? handleKey : undefined}
    >
      <ellipse className="ar-shadow" rx={22} ry={7} fill="#1e293b" opacity={0.16} />
      <g className="ar-bob">
        <rect x={-11} y={-17} width={9} height={17} rx={4} fill="#e2e8f0" stroke={OUTLINE} />
        <rect x={2} y={-17} width={9} height={17} rx={4} fill="#e2e8f0" stroke={OUTLINE} />
        <rect className="ar-wave" x={-24} y={-42} width={8} height={22} rx={4} fill={body} stroke={OUTLINE} />
        <rect x={-17} y={-48} width={34} height={33} rx={12} fill={body} stroke={OUTLINE} />
        <Outfit look={look} accent={accent} />
        <g className={HAND_MOTION[look]}>
          <rect x={16} y={-42} width={8} height={22} rx={4} fill={body} stroke={OUTLINE} />
          <HandItem look={look} accent={accent} />
        </g>
        <rect x={-23} y={-82} width={46} height={36} rx={15} fill={body} stroke={OUTLINE} />
        <circle cx={-24} cy={-64} r={4} fill={accent} />
        <circle cx={24} cy={-64} r={4} fill={accent} />
        <rect x={-17} y={-76} width={34} height={22} rx={9} fill="#2b3350" />
        {smiling ? (
          <>
            <path d="M-11 -64 q4 -6 8 0 M3 -64 q4 -6 8 0" fill="none" stroke="#67e8f9" strokeWidth={2.5} strokeLinecap="round" />
            <path d="M-4 -59 q4 3 8 0" fill="none" stroke="#f9a8d4" strokeWidth={2} strokeLinecap="round" />
          </>
        ) : (
          <>
            <rect x={-11} y={-69} width={7} height={7} rx={3.5} fill="#67e8f9" />
            <rect x={4} y={-69} width={7} height={7} rx={3.5} fill="#67e8f9" />
          </>
        )}
        <Headwear look={look} accent={accent} />
      </g>
      {label && (
        <g transform="translate(0 -122)">
          {/* 누를 수 있는 직원은 이름표를 색으로 채웁니다. */}
          <rect className="ar-label" x={-labelWidth / 2} y={-12 - roleHeight} width={labelWidth} height={23 + roleHeight} rx={11.5} fill={onSelect ? accent : "#fff"} stroke={accent} strokeWidth={1.5} />
          <text y={4 - roleHeight} textAnchor="middle" fontSize={13} fontWeight={700} fill={onSelect ? "#fff" : "#334155"}>
            {label}
          </text>
          {role && (
            <text y={4} textAnchor="middle" fontSize={12} fontWeight={800} fill={onSelect ? "#fff" : accent}>
              {role}
            </text>
          )}
        </g>
      )}
      {badge > 0 && (
        <g aria-hidden="true" transform="translate(0 -152)">
          <rect x={-10 - badgeText.length * 3.5} y={-13} width={20 + badgeText.length * 7} height={26} rx={13} fill="#ef4444" stroke="#fff" strokeWidth={2.5} />
          <text y={5} textAnchor="middle" fontSize={14} fontWeight={800} fill="#fff">
            {badgeText}
          </text>
        </g>
      )}
    </g>
  );
}
