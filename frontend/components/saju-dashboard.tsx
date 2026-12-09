"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiBaseUrl } from "@/lib/api";

type Pillar = {
  position: string;
  stem: string;
  stemKo: string;
  branch: string;
  branchKo: string;
};
type Element = { name: string; count: number };
type SajuResult = {
  isDummy: boolean;
  pillars: Pillar[];
  elements: Element[];
  summary: string;
};

const fieldClassName = "mt-1 h-10 w-full";

function isSajuResult(data: unknown): data is SajuResult {
  const value = data as Partial<SajuResult> | null;
  return (
    !!value &&
    Array.isArray(value.pillars) &&
    value.pillars.length === 4 &&
    Array.isArray(value.elements) &&
    typeof value.summary === "string"
  );
}

export function SajuDashboard() {
  const [birthDate, setBirthDate] = useState("1995-03-15");
  const [calendar, setCalendar] = useState<"solar" | "lunar">("solar");
  const [birthTime, setBirthTime] = useState("14:30");
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [gender, setGender] = useState<"female" | "male">("female");
  const [result, setResult] = useState<SajuResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setResult(null);

    const apiBaseUrl = getApiBaseUrl();
    if (!apiBaseUrl) {
      setError("백엔드 서버 주소(NEXT_PUBLIC_API_BASE_URL)가 설정되지 않았습니다.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${apiBaseUrl}/saju`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthDate,
          calendar,
          birthTime: timeUnknown ? null : birthTime,
          gender,
        }),
      });
      if (!response.ok) throw new Error();
      const data: unknown = await response.json();
      if (!isSajuResult(data)) throw new Error();
      setResult(data);
    } catch {
      setError("사주 결과를 불러오지 못했습니다. 입력값을 확인해 주세요.");
    } finally {
      setLoading(false);
    }
  }

  const maxCount = Math.max(1, ...(result?.elements.map((e) => e.count) ?? []));

  return (
    <section
      aria-labelledby="saju-title"
      className="min-w-0 rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xl sm:p-5"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Image
            src="/tiger-icon.png"
            alt=""
            width={28}
            height={28}
            className="size-7 shrink-0 object-contain dark:invert"
          />
          <div className="min-w-0">
            <h1 id="saju-title" className="text-lg font-semibold leading-tight sm:text-xl">
              사주풀이
            </h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              생년월일시로 보는 나의 사주팔자
            </p>
          </div>
        </div>
        <span className="rounded-full bg-muted px-3 py-1 text-[11px] text-muted-foreground">
          실습 프로젝트 02
        </span>
      </header>

      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={handleSubmit}>
        <div className="text-xs">
          <Label htmlFor="saju-birth-date" className="text-xs font-normal">
            생년월일
          </Label>
          <Input
            id="saju-birth-date"
            className={fieldClassName}
            type="date"
            required
            value={birthDate}
            onChange={(event) => setBirthDate(event.target.value)}
          />
        </div>
        <div className="text-xs">
          <Label htmlFor="saju-calendar" className="text-xs font-normal">
            양력/음력
          </Label>
          <Select
            value={calendar}
            onValueChange={(value) => setCalendar(value === "lunar" ? "lunar" : "solar")}
          >
            <SelectTrigger id="saju-calendar" className={fieldClassName}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="solar">양력</SelectItem>
              <SelectItem value="lunar">음력</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="text-xs">
          <Label htmlFor="saju-birth-time" className="text-xs font-normal">
            태어난 시간
          </Label>
          <Input
            id="saju-birth-time"
            className={fieldClassName}
            type="time"
            required={!timeUnknown}
            disabled={timeUnknown}
            value={birthTime}
            onChange={(event) => setBirthTime(event.target.value)}
          />
          <div className="mt-1 flex items-center gap-1.5">
            <Checkbox
              id="saju-time-unknown"
              checked={timeUnknown}
              onCheckedChange={(checked) => setTimeUnknown(checked === true)}
            />
            <Label
              htmlFor="saju-time-unknown"
              className="text-xs font-normal text-muted-foreground"
            >
              시간 모름
            </Label>
          </div>
        </div>
        <div className="text-xs">
          <Label htmlFor="saju-gender" className="text-xs font-normal">
            성별
          </Label>
          <Select
            value={gender}
            onValueChange={(value) => setGender(value === "male" ? "male" : "female")}
          >
            <SelectTrigger id="saju-gender" className={fieldClassName}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="female">여성</SelectItem>
              <SelectItem value="male">남성</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={loading} className="h-10 w-full sm:col-span-2">
          {loading ? "불러오는 중..." : "사주 보기"}
        </Button>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-xs text-destructive">
          {error}
        </p>
      )}

      <div aria-live="polite">
        {result && (
          <div className="mt-4 space-y-3">
            <section className="rounded-xl border border-border p-3 sm:p-4">
              <h2 className="text-sm font-semibold">사주팔자 (4기둥)</h2>
              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                {result.pillars.map((pillar) => (
                  <div
                    key={pillar.position}
                    className="rounded-lg border border-border p-2"
                  >
                    <p className="text-[11px] text-muted-foreground">{pillar.position}</p>
                    <p className="mt-1 text-2xl font-bold leading-8">{pillar.stem}</p>
                    <p className="text-[11px] text-muted-foreground">{pillar.stemKo}</p>
                    <p className="mt-1 text-2xl font-bold leading-8">{pillar.branch}</p>
                    <p className="text-[11px] text-muted-foreground">{pillar.branchKo}</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">위: 천간 · 아래: 지지</p>
            </section>

            <div className="grid gap-3 md:grid-cols-2">
              <section className="rounded-xl border border-border p-3 sm:p-4">
                <h2 className="text-sm font-semibold">오행 분포</h2>
                <ul className="mt-3 space-y-2">
                  {result.elements.map((element) => (
                    <li key={element.name} className="flex items-center gap-2 text-xs">
                      <span className="w-4">{element.name}</span>
                      <div
                        role="progressbar"
                        aria-label={`${element.name} 개수`}
                        aria-valuemin={0}
                        aria-valuemax={maxCount}
                        aria-valuenow={element.count}
                        className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
                      >
                        <div
                          className="h-full rounded-full bg-muted-foreground"
                          style={{ width: `${(element.count / maxCount) * 100}%` }}
                        />
                      </div>
                      <span className="w-3 text-right">{element.count}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-xl border border-border p-3 sm:p-4">
                <h2 className="text-sm font-semibold">한 줄 풀이</h2>
                <p className="mt-3 text-sm leading-6 text-foreground">{result.summary}</p>
              </section>
            </div>
          </div>
        )}
      </div>

      {result?.isDummy && (
        <p className="mt-3 text-[11px] leading-4 text-muted-foreground">
          화면 구성용 더미 데이터이며 실제 만세력 계산과 연결되지 않았습니다.
        </p>
      )}
    </section>
  );
}
