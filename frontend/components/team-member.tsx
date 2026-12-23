"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminFetch } from "@/components/mail-manager";

export type ColorKey = "blue" | "green" | "purple" | "orange" | "pink" | "yellow";
export type AccessoryKey = "none" | "cap" | "headphones" | "ribbon" | "crown" | "glasses";
export type RoleKey = "publisher" | "developer" | "architect" | "data_admin";

export type TeamProfile = {
  user_id: string;
  seat_id: number;
  nickname: string;
  color_key: ColorKey;
  accessory_key: AccessoryKey;
  role_key: RoleKey | null;
  position_x: number | null;
  position_y: number | null;
  has_joined: boolean;
  is_checked_in: boolean;
  is_own: boolean;
  can_edit: boolean;
};

export type TeamProfileList = { items: TeamProfile[]; meeting_active: boolean };

const NICKNAME_MAX_LENGTH = 10;
const OUTLINE = "#8a97b4";
const OPTION_CLASS_NAME =
  "h-auto flex-col gap-1 px-1 py-2 text-xs aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary";

export const ROBOT_COLORS: Record<ColorKey, { label: string; main: string; soft: string }> = {
  blue: { label: "파랑", main: "#3b82f6", soft: "#dbeafe" },
  green: { label: "초록", main: "#10b981", soft: "#d1fae5" },
  purple: { label: "보라", main: "#8b5cf6", soft: "#ede9fe" },
  orange: { label: "주황", main: "#f97316", soft: "#ffedd5" },
  pink: { label: "분홍", main: "#ec4899", soft: "#fce7f3" },
  yellow: { label: "노랑", main: "#eab308", soft: "#fef9c3" },
};

const ACCESSORIES: Record<AccessoryKey, string> = {
  none: "없음",
  cap: "모자",
  headphones: "헤드폰",
  ribbon: "리본",
  crown: "왕관",
  glasses: "안경",
};

export const ROLES: Record<RoleKey, { label: string; short: string }> = {
  publisher: { label: "퍼블리셔", short: "FE" },
  developer: { label: "디벨로퍼", short: "DEV" },
  architect: { label: "아키텍트", short: "AA" },
  data_admin: { label: "데이터관리자", short: "DBA" },
};

const ROLE_KEYS: RoleKey[] = ["publisher", "developer", "architect", "data_admin"];
const COLOR_KEYS: ColorKey[] = ["blue", "green", "purple", "orange", "pink", "yellow"];
const ACCESSORY_KEYS: AccessoryKey[] = ["none", "cap", "headphones", "ribbon", "crown", "glasses"];

function RobotAccessory({ accessory, color }: { accessory: AccessoryKey; color: string }) {
  switch (accessory) {
    case "cap":
      return (
        <g stroke="#334155" strokeLinejoin="round">
          <path d="M-20 -76 Q-18 -97 0 -97 Q18 -97 20 -76 Z" fill={color} />
          <path d="M8 -78 H34 Q32 -71 20 -73 H8 Z" fill={color} />
        </g>
      );
    case "headphones":
      return (
        <>
          <path d="M-25 -64 Q-25 -91 0 -91 Q25 -91 25 -64" fill="none" stroke="#334155" strokeWidth={4} />
          {[-30, 21].map((x) => <rect key={x} x={x} y={-72} width={9} height={17} rx={4} fill={color} stroke="#334155" />)}
        </>
      );
    case "ribbon":
      return (
        <g fill={color} stroke="#334155" strokeLinejoin="round">
          <polygon points="12,-83 -2,-92 -2,-74" />
          <polygon points="12,-83 26,-92 26,-74" />
          <circle cx={12} cy={-83} r={4} />
        </g>
      );
    case "crown":
      return <polygon points="-17,-79 -19,-98 -8,-89 0,-102 8,-89 19,-98 17,-79" fill="#facc15" stroke="#a16207" strokeLinejoin="round" />;
    case "glasses":
      return (
        <g fill="#fff" fillOpacity={0.2} stroke="#facc15" strokeWidth={2.5}>
          <circle cx={-8} cy={-65} r={8} />
          <circle cx={8} cy={-65} r={8} />
        </g>
      );
    case "none":
      return null;
  }
}

/** 팀원 로봇입니다. (0, 0)이 발밑이고, 쉬는 중이면 눈을 감고, 앉으면 다리를 접고, 책상에서 일하면 다리가 책상에 가려집니다. */
export function TeamRobot({
  color,
  accessory,
  resting = false,
  seated = false,
  working = false,
}: {
  color: ColorKey;
  accessory: AccessoryKey;
  resting?: boolean;
  seated?: boolean;
  working?: boolean;
}) {
  const { main, soft } = ROBOT_COLORS[color];
  return (
    <g>
      {!working && [-11, 2].map((x) => <rect key={x} x={x} y={-17} width={9} height={seated ? 9 : 17} rx={4} fill="#e2e8f0" stroke={OUTLINE} />)}
      {[-24, 16].map((x) => <rect key={x} x={x} y={-42} width={8} height={22} rx={4} fill={soft} stroke={OUTLINE} />)}
      <rect x={-17} y={-48} width={34} height={33} rx={12} fill={main} stroke={OUTLINE} />
      <rect x={-9} y={-37} width={18} height={12} rx={4} fill="#fff" opacity={0.85} />
      {accessory !== "cap" && accessory !== "crown" && (
        <>
          <line x1={0} y1={-80} x2={0} y2={-89} stroke={OUTLINE} strokeWidth={2} />
          <circle cx={0} cy={-91} r={4} fill={main} />
        </>
      )}
      {[-24, 24].map((cx) => <circle key={cx} cx={cx} cy={-64} r={4} fill={main} />)}
      <rect x={-23} y={-82} width={46} height={36} rx={15} fill={soft} stroke={OUTLINE} />
      <rect x={-17} y={-76} width={34} height={22} rx={9} fill="#2b3350" />
      {[-11, 3].map((x) =>
        resting ? (
          <path key={x} d={`M${x} -66 q4 4 8 0`} fill="none" stroke="#67e8f9" strokeWidth={2.5} strokeLinecap="round" />
        ) : (
          <rect key={x} x={x + 0.5} y={-69} width={7} height={7} rx={3.5} fill="#67e8f9" />
        ),
      )}
      <RobotAccessory accessory={accessory} color={main} />
    </g>
  );
}

export function TeamProfileEditor({
  profile,
  onSaved,
  onClose,
}: {
  profile: TeamProfile;
  onSaved: (profile: TeamProfile) => void;
  onClose: () => void;
}) {
  const [nickname, setNickname] = useState(profile.nickname);
  const [color, setColor] = useState<ColorKey>(profile.color_key);
  const [accessory, setAccessory] = useState<AccessoryKey>(profile.accessory_key);
  const [role, setRole] = useState<RoleKey | null>(profile.role_key);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(action: "" | "/check-in" | "/check-out", body?: string) {
    setSaving(true);
    setError(null);
    try {
      onSaved(
        await adminFetch<TeamProfile>(`/auth/team/profiles/${encodeURIComponent(profile.user_id)}${action}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
        }),
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "저장하지 못했습니다.");
      setSaving(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!nickname.trim()) {
      setError("닉네임을 입력해 주세요.");
      return;
    }
    if (!role) {
      setError("역할을 골라 주세요.");
      return;
    }
    // 아직 밖에 있으면 저장하면서 바로 출근합니다.
    void send(profile.is_checked_in ? "" : "/check-in", JSON.stringify({ nickname, color_key: color, accessory_key: accessory, role_key: role }));
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={save} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{profile.is_checked_in ? `${profile.nickname} 로봇 꾸미기` : `${profile.nickname} 출근 준비`}</DialogTitle>
            <DialogDescription>
              {profile.is_checked_in
                ? "닉네임과 역할, 로봇의 색과 장식을 바꿀 수 있습니다."
                : "닉네임과 역할, 로봇의 모습을 정하고 출근하기를 누르면 자기 자리로 걸어갑니다."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="team-nickname">닉네임 (최대 {NICKNAME_MAX_LENGTH}자)</Label>
            <Input
              id="team-nickname"
              value={nickname}
              maxLength={NICKNAME_MAX_LENGTH}
              onChange={(event) => setNickname(event.target.value)}
            />
          </div>
          <div role="group" aria-label="역할" className="grid grid-cols-4 gap-2">
            {ROLE_KEYS.map((key) => (
              <Button
                key={key}
                type="button"
                variant="outline"
                aria-pressed={role === key}
                className={OPTION_CLASS_NAME}
                onClick={() => setRole(key)}
              >
                <span className="text-sm font-bold">{ROLES[key].short}</span>
                {ROLES[key].label}
              </Button>
            ))}
          </div>
          <svg aria-hidden="true" viewBox="-45 -108 90 112" className="mx-auto h-32 w-28 rounded-lg bg-muted">
            <TeamRobot color={color} accessory={accessory} />
          </svg>
          <div role="group" aria-label="색" className="grid grid-cols-6 gap-2">
            {COLOR_KEYS.map((key) => (
              <Button
                key={key}
                type="button"
                variant="outline"
                aria-pressed={color === key}
                className={OPTION_CLASS_NAME}
                onClick={() => setColor(key)}
              >
                <span aria-hidden="true" className="size-5 rounded-full" style={{ backgroundColor: ROBOT_COLORS[key].main }} />
                {ROBOT_COLORS[key].label}
              </Button>
            ))}
          </div>
          <div role="group" aria-label="장식" className="grid grid-cols-6 gap-2">
            {ACCESSORY_KEYS.map((key) => (
              <Button
                key={key}
                type="button"
                variant="outline"
                aria-pressed={accessory === key}
                className={OPTION_CLASS_NAME}
                onClick={() => setAccessory(key)}
              >
                {ACCESSORIES[key]}
              </Button>
            ))}
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            {profile.is_checked_in && (
              <Button type="button" variant="outline" disabled={saving} className="sm:mr-auto" onClick={() => void send("/check-out")}>
                퇴근하기
              </Button>
            )}
            <Button type="button" variant="outline" onClick={onClose}>취소</Button>
            <Button type="submit" disabled={saving}>{saving ? "저장 중..." : profile.is_checked_in ? "저장" : "출근하기"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
