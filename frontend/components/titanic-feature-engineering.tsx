"use client";

import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiBaseUrl } from "@/lib/api";

type DataType = "integer" | "float" | "string";
type Scale = "nominal" | "ordinal" | "interval" | "ratio";

// 백엔드 FeatureSummary(Pydantic) 응답 구조와 동일합니다.
type TitanicFeature = {
  feature: string;
  data_type: DataType;
  scale: Scale;
  missing_count: number;
  missing_rate: number;
  outlier_count: number | null;
  is_target: boolean;
  default_processing: string;
};

// 백엔드 DerivedFeature(Pydantic) 응답 구조와 동일합니다.
type TitanicDerivedFeature = {
  feature: string;
  data_type: DataType;
  scale: Scale;
};

// 백엔드 PreprocessRequest / PreprocessResult(Pydantic) 구조와 동일합니다.
type TitanicPreprocessRequest = {
  features: { feature: string; processing: string }[];
};
type TitanicPreprocessResult = {
  row_count: number;
  column_count: number;
  missing_count: number;
  columns: string[];
  preview_rows: Record<string, string | number | null>[];
};

// 화면 표시용 한글 레이블입니다.
const FEATURE_LABELS: Record<string, string> = {
  survived: "생존 여부",
  passenger_id: "승객 번호",
  pclass: "객실 등급",
  name: "이름",
  gender: "성별",
  age: "나이",
  sib_sp: "동반 형제·배우자 수",
  parch: "동반 부모·자녀 수",
  ticket: "티켓 번호",
  fare: "운임",
  cabin: "객실 번호",
  embarked: "탑승 항구",
  title: "호칭",
  age_band: "나이대",
  fare_band: "운임 밴드",
};

const DATA_TYPE_LABELS: Record<DataType, string> = {
  integer: "정수",
  float: "실수",
  string: "문자열",
};

const SCALE_LABELS: Record<Scale, string> = {
  nominal: "명목",
  ordinal: "서열",
  interval: "구간",
  ratio: "비율",
};

const PROCESSING_OPTIONS = [
  { value: "keep", label: "그대로 사용" },
  { value: "fill_median", label: "결측치 중앙값 대체" },
  { value: "fill_mode", label: "결측치 최빈값 대체" },
  { value: "binning", label: "구간화" },
  { value: "label_encoding", label: "라벨 인코딩" },
  { value: "one_hot_encoding", label: "원-핫 인코딩" },
  { value: "standard_scaling", label: "표준화 스케일링" },
  { value: "remove_outliers", label: "이상치 제거" },
  { value: "drop", label: "컬럼 삭제" },
] as const;

// 파생 피처는 모두 범주형이라 범주형 처리 방법만 보여줍니다.
const DERIVED_PROCESSING_OPTIONS: readonly { value: string; label: string }[] =
  PROCESSING_OPTIONS.filter((option) =>
    ["keep", "label_encoding", "one_hot_encoding"].includes(option.value)
  );

// 피처별로 처리 방법 문구가 다른 파생 피처입니다. "none"은 아직 고르지 않은 상태입니다.
const DERIVED_PROCESSING_OPTIONS_BY_FEATURE: Record<
  string,
  readonly { value: string; label: string }[]
> = {
  title: [
    { value: "none", label: "방법 선택" },
    { value: "extract_title", label: "호칭 추출" },
    { value: "group_rare_titles", label: "희소 호칭 통합" },
  ],
  age_band: [
    { value: "none", label: "방법 선택" },
    { value: "decade_bins", label: "10세 단위" },
    { value: "life_stage_bins", label: "생애주기별" },
    { value: "quartile_bins", label: "4분위" },
  ],
  fare_band: [
    { value: "none", label: "방법 선택" },
    { value: "equal_width_4_bins", label: "동일 너비 4구간" },
    { value: "quartile_bins", label: "4분위" },
    { value: "quintile_bins", label: "5분위" },
  ],
};

type FeatureChoice = { is_used: boolean; processing: string };

const headClassName = "text-slate-200";
const selectClassName =
  "h-8 w-44 border-white/15 bg-[#111111] text-white dark:bg-[#111111]";

function featureLabel(feature: string) {
  return FEATURE_LABELS[feature] ?? feature;
}

function ScaleCell({ scale }: { scale: Scale }) {
  const kind = scale === "nominal" || scale === "ordinal" ? "범주형" : "수치형";
  return (
    <TableCell>
      {SCALE_LABELS[scale]}{" "}
      <span className="text-xs text-slate-400">{kind}</span>
    </TableCell>
  );
}

function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const apiBaseUrl = getApiBaseUrl();
  if (!apiBaseUrl) {
    return Promise.reject(
      new Error(
        "백엔드 서버 주소(NEXT_PUBLIC_API_BASE_URL)가 설정되지 않았습니다."
      )
    );
  }
  return fetch(`${apiBaseUrl}${path}`, init).then(async (response) => {
    if (!response.ok) {
      const body: unknown = await response.json().catch(() => null);
      const detail =
        body && typeof body === "object" && "detail" in body
          ? body.detail
          : null;
      throw new Error(
        typeof detail === "string" ? detail : "요청을 처리하지 못했습니다."
      );
    }
    return response.json() as Promise<T>;
  });
}

export function TitanicFeatureEngineering() {
  const [features, setFeatures] = useState<TitanicFeature[]>([]);
  const [derivedFeatures, setDerivedFeatures] = useState<
    TitanicDerivedFeature[]
  >([]);
  const [choices, setChoices] = useState<Record<string, FeatureChoice>>({});
  const [derivedChoices, setDerivedChoices] = useState<
    Record<string, FeatureChoice>
  >({});
  const [error, setError] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [result, setResult] = useState<TitanicPreprocessResult | null>(null);

  useEffect(() => {
    Promise.all([
      fetchJson<TitanicFeature[]>("/titanic/features"),
      fetchJson<TitanicDerivedFeature[]>("/titanic/derived-features"),
    ])
      .then(([featureData, derivedData]) => {
        if (!Array.isArray(featureData) || !Array.isArray(derivedData)) {
          throw new Error("피처 정보를 불러오지 못했습니다.");
        }
        setFeatures(featureData);
        setChoices(
          Object.fromEntries(
            featureData
              .filter((item) => !item.is_target)
              .map((item) => [
              item.feature,
              { is_used: true, processing: item.default_processing },
            ])
          )
        );
        setDerivedFeatures(derivedData);
        setDerivedChoices(
          Object.fromEntries(
            derivedData.map((item) => [
              item.feature,
              {
                is_used: false,
                processing: DERIVED_PROCESSING_OPTIONS_BY_FEATURE[item.feature]
                  ? "none"
                  : "",
              },
            ])
          )
        );
      })
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : "피처 정보를 불러오지 못했습니다."
        )
      );
  }, []);

  function updateChoice(feature: string, change: Partial<FeatureChoice>) {
    setChoices((previous) => ({
      ...previous,
      [feature]: { ...previous[feature], ...change },
    }));
  }

  function updateDerivedChoice(feature: string, change: Partial<FeatureChoice>) {
    setDerivedChoices((previous) => ({
      ...previous,
      [feature]: { ...previous[feature], ...change },
    }));
  }

  // 파생 피처는 연습용 선택이라 전처리 요청에 포함하지 않습니다.
  const selectableFeatures = features.filter((item) => !item.is_target);
  const usedFeatures = selectableFeatures.filter(
    (item) => choices[item.feature]?.is_used
  );
  const derivedSelectedCount = Object.values(derivedChoices).filter(
    (item) => item.is_used
  ).length;

  function handleApply() {
    const requestBody: TitanicPreprocessRequest = {
      features: usedFeatures.map((item) => ({
        feature: item.feature,
        processing: choices[item.feature].processing,
      })),
    };
    setIsApplying(true);
    setApplyError(null);
    setResult(null);
    fetchJson<TitanicPreprocessResult>("/titanic/preprocess", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    })
      .then(setResult)
      .catch((reason: unknown) =>
        setApplyError(
          reason instanceof Error && reason.message
            ? reason.message
            : "전처리를 적용하지 못했습니다."
        )
      )
      .finally(() => setIsApplying(false));
  }

  return (
    <section
      aria-labelledby="titanic-feature-title"
      className="min-w-0 rounded-2xl border border-white/15 bg-[#101010] p-4 text-white shadow-xl sm:p-5 lg:col-span-2"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div>
          <h2
            id="titanic-feature-title"
            className="text-lg font-semibold leading-tight sm:text-xl"
          >
            피처 엔지니어링
          </h2>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">
            train.csv · 사용할 피처와 처리 방법을 선택하세요
          </p>
        </div>
        {selectableFeatures.length > 0 && (
          <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] text-slate-200">
            사용 {usedFeatures.length} / {selectableFeatures.length}
          </span>
        )}
      </header>

      {error && (
        <p role="alert" className="mt-4 text-xs text-rose-400">
          {error}
        </p>
      )}

      <Table className="mt-4">
        <TableHeader>
          <TableRow className="border-white/15 hover:bg-transparent">
            <TableHead className={headClassName}>사용</TableHead>
            <TableHead className={headClassName}>피처</TableHead>
            <TableHead className={headClassName}>데이터 타입</TableHead>
            <TableHead className={headClassName}>스케일</TableHead>
            <TableHead className={headClassName}>결측치</TableHead>
            <TableHead className={headClassName}>아웃라이어</TableHead>
            <TableHead className={headClassName}>처리 방법</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {features.map((item) => {
            const choice = choices[item.feature];
            const label = featureLabel(item.feature);
            if (item.is_target) {
              return (
                <TableRow
                  key={item.feature}
                  className="border-white/15 bg-white/5 hover:bg-white/5"
                >
                  <TableCell>
                    <Lock
                      aria-label="선택 불가"
                      className="size-4 text-slate-400"
                    />
                  </TableCell>
                  <TableCell>
                    {label}{" "}
                    <span className="text-slate-400">({item.feature})</span>
                  </TableCell>
                  <TableCell>{DATA_TYPE_LABELS[item.data_type]}</TableCell>
                  <ScaleCell scale={item.scale} />
                  <TableCell>
                    {item.missing_count}건 · {item.missing_rate}%
                  </TableCell>
                  <TableCell className="text-slate-400">—</TableCell>
                  <TableCell className="font-semibold">정답 컬럼</TableCell>
                </TableRow>
              );
            }
            return (
              <TableRow
                key={item.feature}
                className={`border-white/15 hover:bg-white/5 ${
                  choice?.is_used ? "" : "opacity-50"
                }`}
              >
                <TableCell>
                  <Checkbox
                    aria-label={`${label} 사용`}
                    checked={choice?.is_used ?? false}
                    onCheckedChange={(checked) =>
                      updateChoice(item.feature, { is_used: checked === true })
                    }
                  />
                </TableCell>
                <TableCell>
                  {label} <span className="text-slate-400">({item.feature})</span>
                </TableCell>
                <TableCell>{DATA_TYPE_LABELS[item.data_type]}</TableCell>
                <ScaleCell scale={item.scale} />
                <TableCell
                  className={item.missing_count > 0 ? "text-amber-300" : ""}
                >
                  {item.missing_count}건 · {item.missing_rate}%
                </TableCell>
                <TableCell
                  className={
                    item.outlier_count ? "text-amber-300" : "text-slate-400"
                  }
                >
                  {item.outlier_count === null ? "-" : `${item.outlier_count}건`}
                </TableCell>
                <TableCell>
                  <Select
                    value={choice?.processing ?? "keep"}
                    onValueChange={(value) =>
                      updateChoice(item.feature, { processing: value })
                    }
                    disabled={!choice?.is_used}
                  >
                    <SelectTrigger
                      aria-label={`${label} 처리 방법`}
                      className={selectClassName}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROCESSING_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <p className="mt-3 text-[11px] leading-4 text-slate-400">
        아웃라이어는 비율 척도 피처만 IQR(1.5배) 기준으로 계산합니다.
      </p>

      {derivedFeatures.length > 0 && (
        <section aria-labelledby="titanic-derived-title" className="mt-6">
          <div className="flex flex-wrap items-baseline gap-2 border-b border-white/15 pb-3">
            <h3 id="titanic-derived-title" className="text-sm font-semibold">
              파생 피처 · {derivedSelectedCount}개 선택
            </h3>
            <p className="text-xs text-slate-400">
              연습용 선택입니다. 전처리 결과에는 반영되지 않습니다.
            </p>
          </div>
          <Table className="mt-2">
            <TableHeader>
              <TableRow className="border-white/15 hover:bg-transparent">
                <TableHead className={headClassName}>사용</TableHead>
                <TableHead className={headClassName}>피처</TableHead>
                <TableHead className={headClassName}>데이터 타입</TableHead>
                <TableHead className={headClassName}>스케일</TableHead>
                <TableHead className={headClassName}>결측치</TableHead>
                <TableHead className={headClassName}>아웃라이어</TableHead>
                <TableHead className={headClassName}>처리 방법</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {derivedFeatures.map((item) => {
                const choice = derivedChoices[item.feature];
                const label = featureLabel(item.feature);
                return (
                  <TableRow
                    key={item.feature}
                    className="border-white/15 hover:bg-white/5"
                  >
                    <TableCell>
                      <Checkbox
                        aria-label={`${label} 사용`}
                        checked={choice?.is_used ?? false}
                        onCheckedChange={(checked) =>
                          updateDerivedChoice(item.feature, {
                            is_used: checked === true,
                          })
                        }
                      />
                    </TableCell>
                    <TableCell>
                      {label}{" "}
                      <span className="text-slate-400">({item.feature})</span>
                    </TableCell>
                    <TableCell>{DATA_TYPE_LABELS[item.data_type]}</TableCell>
                    <ScaleCell scale={item.scale} />
                    <TableCell className="text-slate-400">—</TableCell>
                    <TableCell className="text-slate-400">—</TableCell>
                    <TableCell>
                      <Select
                        value={choice?.processing ?? ""}
                        onValueChange={(value) =>
                          updateDerivedChoice(item.feature, { processing: value })
                        }
                        disabled={!choice?.is_used}
                      >
                        <SelectTrigger
                          aria-label={`${label} 처리 방법`}
                          className={selectClassName}
                        >
                          <SelectValue placeholder="방법 선택" />
                        </SelectTrigger>
                        <SelectContent>
                          {(
                            DERIVED_PROCESSING_OPTIONS_BY_FEATURE[item.feature] ??
                            DERIVED_PROCESSING_OPTIONS
                          ).map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </section>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-white/15 pt-4">
        {applyError && (
          <p role="alert" className="mr-auto text-xs text-rose-400">
            {applyError}
          </p>
        )}
        <Button
          type="button"
          onClick={handleApply}
          disabled={isApplying || usedFeatures.length === 0}
          className="h-10 bg-[#283847] px-6 text-white hover:bg-[#344a5c] focus-visible:border-cyan-300 focus-visible:ring-cyan-300/50"
        >
          {isApplying ? "적용 중..." : "전처리 적용"}
        </Button>
      </div>

      {result && (
        <section
          aria-labelledby="titanic-preprocess-result-title"
          aria-live="polite"
          className="mt-4 rounded-xl border border-white/15 p-3 sm:p-4"
        >
          <h3
            id="titanic-preprocess-result-title"
            className="text-sm font-semibold"
          >
            전처리 결과
          </h3>
          <dl className="mt-3 grid grid-cols-3 gap-2">
            {[
              { label: "행 수", value: `${result.row_count}행` },
              { label: "컬럼 수", value: `${result.column_count}개` },
              { label: "남은 결측치", value: `${result.missing_count}건` },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-white/15 p-3"
              >
                <dt className="text-xs text-slate-300">{item.label}</dt>
                <dd className="mt-1 text-lg font-bold">{item.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-slate-300">상위 5행 미리보기</p>
          <Table className="mt-1">
            <TableHeader>
              <TableRow className="border-white/15 hover:bg-transparent">
                {result.columns.map((column) => (
                  <TableHead key={column} className={headClassName}>
                    {column}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.preview_rows.map((row, rowIndex) => (
                <TableRow key={rowIndex} className="border-white/15">
                  {result.columns.map((column) => (
                    <TableCell key={column}>{row[column] ?? "-"}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
    </section>
  );
}
