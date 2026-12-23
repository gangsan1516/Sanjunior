"use client";

import { useState } from "react";
import { RotateCcw, Send, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchJson } from "@/lib/api";
import { useAllocationStore } from "@/stores/allocation-store";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// 배분 전략은 backend/seoul/strategy 폴더의 전략 이름과 같습니다.
const STRATEGIES = [
  { value: "equal", label: "균등 배분" },
  { value: "proportional", label: "비례 배분" },
  { value: "weighted", label: "가중치 배분" },
  { value: "greedy", label: "탐욕 알고리즘" },
  { value: "integer_programming", label: "정수계획법" },
  { value: "genetic", label: "유전 알고리즘" },
];

type AllocationSettingsValue = {
  year: number;
  total_cctv: number;
  minimum_per_district: number;
  maximum_per_district: number;
  strategy: string;
};

const DEFAULT_SETTINGS: AllocationSettingsValue = {
  year: 2027,
  total_cctv: 1000,
  minimum_per_district: 10,
  maximum_per_district: 150,
  strategy: "integer_programming",
};

const SLIDERS = [
  { key: "total_cctv", label: "신규 설치 목표(대)", min: 100, max: 5000, step: 100 },
  { key: "minimum_per_district", label: "자치구별 최소(대)", min: 0, max: 200, step: 5 },
  { key: "maximum_per_district", label: "자치구별 최대(대)", min: 0, max: 200, step: 5 },
] as const;

// 백엔드 allocation_result.py(Pydantic) 응답 구조와 동일합니다.
type DistrictAllocation = {
  district: string;
  allocated_cctv: number;
  current_cctv: number;
  arrest_rate: number;
  expected_arrest_rate: number;
};

type AllocationResult = {
  year: number;
  total_cctv: number;
  minimum_per_district: number;
  maximum_per_district: number;
  strategy: string;
  objective: string;
  arrest_effect: number;
  current_arrest_rate: number;
  expected_arrest_rate: number;
  allocations: DistrictAllocation[];
};

function strategyLabel(value: string) {
  return STRATEGIES.find((strategy) => strategy.value === value)?.label ?? value;
}

export function AllocationSettings() {
  const [settings, setSettings] = useState<AllocationSettingsValue>(DEFAULT_SETTINGS);
  const [result, setResult] = useState<AllocationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const setAllocations = useAllocationStore((state) => state.setAllocations);
  const clearAllocations = useAllocationStore((state) => state.clearAllocations);

  const invalid = settings.minimum_per_district > settings.maximum_per_district;

  function send() {
    setSending(true);
    setError(null);
    fetchJson<AllocationResult>("/seoul/allocation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    })
      .then((response) => {
        setResult(response);
        setAllocations(response.allocations);
      })
      .catch((reason: unknown) => {
        setResult(null);
        clearAllocations();
        setError(
          reason instanceof Error && reason.message ? reason.message : "CCTV 배분을 계산하지 못했습니다."
        );
      })
      .finally(() => setSending(false));
  }

  function update<K extends keyof AllocationSettingsValue>(key: K, value: AllocationSettingsValue[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  return (
    <section className="mt-3 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          <h3 className="font-bold">시뮬레이션 설정</h3>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs">입력 예시</span>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSettings(DEFAULT_SETTINGS);
              setResult(null);
              setError(null);
              clearAllocations();
            }}
          >
            <RotateCcw aria-hidden="true" />
            초기화
          </Button>
          <Button
            type="button"
            disabled={invalid || sending}
            onClick={send}
            className="bg-primary text-primary-foreground hover:bg-primary/85"
          >
            <Send aria-hidden="true" />
            {sending ? "계산 중" : "전송"}
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-[7rem_1fr_1fr_1fr_11rem]">
        <label className="grid gap-2 text-sm font-medium">
          배분 연도
          <Input
            type="number"
            min={2026}
            max={2035}
            value={settings.year}
            onChange={(event) => update("year", Number(event.target.value))}
          />
        </label>

        {SLIDERS.map((slider) => (
          <div key={slider.key} className="grid gap-2 text-sm font-medium">
            <label htmlFor={`allocation-${slider.key}`} className="flex justify-between">
              {slider.label}
              <span className="tabular-nums">{settings[slider.key].toLocaleString()}</span>
            </label>
            <input
              id={`allocation-${slider.key}`}
              type="range"
              min={slider.min}
              max={slider.max}
              step={slider.step}
              value={settings[slider.key]}
              onChange={(event) => update(slider.key, Number(event.target.value))}
              className="h-8 w-full cursor-pointer accent-primary"
            />
            <Input
              type="number"
              aria-label={`${slider.label} 직접 입력`}
              min={slider.min}
              max={slider.max}
              value={settings[slider.key]}
              onChange={(event) => update(slider.key, Number(event.target.value))}
            />
          </div>
        ))}

        <div className="grid gap-2 text-sm font-medium">
          <span id="allocation-strategy-label">배분 전략</span>
          <Select value={settings.strategy} onValueChange={(value) => update("strategy", value)}>
            <SelectTrigger aria-labelledby="allocation-strategy-label" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STRATEGIES.map((strategy) => (
                <SelectItem
                  key={strategy.value}
                  value={strategy.value}
                  className="focus:bg-accent focus:text-accent-foreground"
                >
                  {strategy.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {invalid ? (
        <p role="alert" className="mt-4 text-xs text-destructive">
          자치구별 최소 대수가 최대 대수보다 큽니다. 값을 맞춘 뒤 전송해 주세요.
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="mt-4 text-xs text-destructive">
          {error}
        </p>
      ) : null}

      <p className="mt-4 text-xs text-muted-foreground">
        서울 25개 구 · 전송하면 예상 검거율이 가장 높아지도록 구별 신규 CCTV를 배분해 아래 표와 지도에
        표시합니다. 검거율 효과는 인구 1천 명당 CCTV와 검거율의 로그 회귀로 가정한 실습용 추정치입니다.
      </p>

      {result ? <AllocationResultView result={result} /> : null}
    </section>
  );
}

function AllocationResultView({ result }: { result: AllocationResult }) {
  const gain = result.expected_arrest_rate - result.current_arrest_rate;
  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <p className="font-bold">
          {result.year}년 · {strategyLabel(result.strategy)} · {result.total_cctv.toLocaleString()}대 (구별{" "}
          {result.minimum_per_district}~{result.maximum_per_district}대)
        </p>
        <p>
          서울 예상 검거율 {result.current_arrest_rate.toFixed(2)}% →{" "}
          <b>{result.expected_arrest_rate.toFixed(2)}%</b>{" "}
          <span className="text-muted-foreground">(+{gain.toFixed(2)}%p)</span>
        </p>
      </div>
      <div className="mt-3 max-h-96 overflow-y-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-muted text-left">
            <tr>
              <th className="px-3 py-2.5 font-bold">순위</th>
              <th className="px-3 py-2.5 font-bold">자치구</th>
              <th className="px-3 py-2.5 font-bold">현재 CCTV</th>
              <th className="px-3 py-2.5 font-bold">신규 배분</th>
              <th className="px-3 py-2.5 font-bold">예상 검거율</th>
            </tr>
          </thead>
          <tbody>
            {result.allocations.map((item, index) => (
              <tr key={item.district} className="border-t">
                <td className="px-3 py-2.5">{index + 1}</td>
                <td className="px-3 py-2.5">{item.district}</td>
                <td className="px-3 py-2.5 tabular-nums">{item.current_cctv.toLocaleString()}대</td>
                <td className="px-3 py-2.5 font-bold tabular-nums">+{item.allocated_cctv}대</td>
                <td className="px-3 py-2.5 tabular-nums">
                  {item.arrest_rate.toFixed(2)}% → {item.expected_arrest_rate.toFixed(2)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
