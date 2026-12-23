"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Ship } from "lucide-react";
import { TitanicFeatureEngineering } from "@/components/titanic-feature-engineering";
import { TitanicModelTraining } from "@/components/titanic-model-training";
import { TitanicTableOfContents } from "@/components/titanic-table-of-contents";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchJson, getApiBaseUrl } from "@/lib/api";
import { TITANIC_CONTENT_ID, TITANIC_SECTIONS } from "@/lib/titanic-sections";
import { useTitanicStore } from "@/stores/titanic-store";

// key는 백엔드 TitanicService.summarize_data()의 응답 키와 동일해야 합니다.
const DATA_SUMMARY = [
  { label: "학습 데이터", key: "count", unit: "명", href: "/titanic/train" },
  { label: "테스트 데이터", key: "test_count", unit: "명", href: "/titanic/test" },
  {
    label: "학습 데이터 생존자",
    key: "survivor_count",
    unit: "명",
    href: "/titanic/survivors",
  },
  { label: "학습 데이터 생존율", key: "survival_rate", unit: "%", href: null },
] as const;

type DatasetSummaryItem = { label: string; value: string; href: string | null };
type TitanicSummary = Record<(typeof DATA_SUMMARY)[number]["key"], number>;

// 백엔드 PredictRequest / PredictResult(Pydantic) 구조와 동일합니다.
type TitanicPredictRequest = {
  gender: "male" | "female";
  age: number;
  pclass: number;
};
type TitanicPredictResult = { survived: 0 | 1 };

const fieldClassName =
  "mt-1 h-10 w-full border-border bg-background text-foreground dark:bg-background focus-visible:border-ring focus-visible:ring-ring/50";

export function TitanicSurvivalDashboard() {
  const activeSection = useTitanicStore((state) => state.activeSection);
  const setActiveSection = useTitanicStore((state) => state.setActiveSection);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [gender, setGender] = useState<"female" | "male">("female");
  const [age, setAge] = useState("25");
  const [passengerClass, setPassengerClass] = useState("1");
  const [prediction, setPrediction] = useState<TitanicPredictResult | null>(
    null
  );
  const [isPredicting, setIsPredicting] = useState(false);
  const [predictError, setPredictError] = useState<string | null>(null);
  const [datasetSummary, setDatasetSummary] = useState<DatasetSummaryItem[]>(
    []
  );
  const [summaryError, setSummaryError] = useState<string | null>(null);

  useEffect(() => {
    const apiBaseUrl = getApiBaseUrl();
    const summaryRequest = apiBaseUrl
      ? fetch(`${apiBaseUrl}/titanic/summary`)
      : Promise.reject(new Error("missing api base url"));

    summaryRequest
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data: Partial<TitanicSummary>) => {
        setDatasetSummary(
          DATA_SUMMARY.map(({ label, key, unit, href }) => {
            const value = data[key];
            if (typeof value !== "number") throw new Error();
            return { label, value: `${value}${unit}`, href };
          })
        );
      })
      .catch(() =>
        setSummaryError(
          apiBaseUrl
            ? "데이터 요약을 불러오지 못했습니다."
            : "백엔드 서버 주소(NEXT_PUBLIC_API_BASE_URL)가 설정되지 않았습니다."
        )
      );
  }, []);

  function handlePredict(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const requestBody: TitanicPredictRequest = {
      gender,
      age: Number(age),
      pclass: Number(passengerClass),
    };
    setIsPredicting(true);
    setPredictError(null);
    setPrediction(null);
    fetchJson<TitanicPredictResult>("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    })
      .then(setPrediction)
      .catch((reason: unknown) =>
        setPredictError(
          reason instanceof Error && reason.message
            ? reason.message
            : "생존 여부를 예측하지 못했습니다."
        )
      )
      .finally(() => setIsPredicting(false));
  }

  function handlePreprocessApplied() {
    setActiveSection("preprocess_result");
    headingRef.current?.focus();
  }

  const activeItem = TITANIC_SECTIONS.find((item) => item.id === activeSection);

  return (
    <div className="min-w-0 space-y-5">
      <TitanicTableOfContents activeSection={activeSection} />
      <section
        id={TITANIC_CONTENT_ID}
        aria-labelledby="titanic-survival-title"
        className="min-w-0 scroll-mt-28 rounded-2xl border border-border bg-card p-4 text-foreground shadow-xl sm:p-5"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <Ship aria-hidden="true" className="size-6 shrink-0" />
            <div className="min-w-0">
              <h1
                id="titanic-survival-title"
                className="text-lg font-semibold leading-tight sm:text-xl"
              >
                타이타닉 생존자 예측
              </h1>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Titanic · Machine Learning Project
              </p>
            </div>
          </div>
          <span className="rounded-full bg-muted px-3 py-1 text-[11px] text-foreground">
            실습 프로젝트 01
          </span>
        </header>

        <div className="mt-4 rounded-xl border border-border p-3 sm:p-4">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="mb-4 scroll-mt-28 text-lg font-bold outline-none"
          >
            {activeItem?.number} {activeItem?.title}
          </h2>

          <div hidden={activeSection !== "exploration"}>
            {summaryError && (
              <p role="alert" className="text-xs text-rose-400">
                {summaryError}
              </p>
            )}
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {datasetSummary.map((item) => (
                <div
                  key={item.label}
                  className={`relative min-w-0 rounded-xl border border-border p-3 ${
                    item.href
                      ? "transition-colors hover:border-ring hover:bg-muted/50 has-[a:focus-visible]:border-ring"
                      : ""
                  }`}
                >
                  <dt className="text-xs leading-4 text-muted-foreground">
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="outline-none after:absolute after:inset-0 after:rounded-xl"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      item.label
                    )}
                  </dt>
                  <dd className="mt-1 text-lg font-bold leading-6">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <TitanicFeatureEngineering
            activeSection={activeSection}
            onApplied={handlePreprocessApplied}
          />

          <div hidden={activeSection !== "training"}>
            <TitanicModelTraining />
          </div>

          <div hidden={activeSection !== "prediction"}>
            <section className="mx-auto max-w-md">
              <h3 className="text-base font-semibold">나의 생존 가능성 예측</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                내가 타이타닉에 탑승했다면?
              </p>
              <form className="mt-3 space-y-2" onSubmit={handlePredict}>
                <div className="text-xs">
                  <Label htmlFor="titanic-gender" className="text-xs font-normal">
                    성별
                  </Label>
                  <Select
                    value={gender}
                    disabled={isPredicting}
                    onValueChange={(value) => {
                      setGender(value === "male" ? "male" : "female");
                      setPrediction(null);
                    }}
                  >
                    <SelectTrigger id="titanic-gender" className={fieldClassName}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="female">여성</SelectItem>
                      <SelectItem value="male">남성</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="text-xs">
                  <Label htmlFor="titanic-age" className="text-xs font-normal">
                    나이
                  </Label>
                  <Input
                    id="titanic-age"
                    className={fieldClassName}
                    type="number"
                    min="0"
                    max="100"
                    value={age}
                    required
                    disabled={isPredicting}
                    onChange={(event) => {
                      setAge(event.target.value);
                      setPrediction(null);
                    }}
                  />
                </div>
                <div className="text-xs">
                  <Label htmlFor="titanic-class" className="text-xs font-normal">
                    객실 등급
                  </Label>
                  <Select
                    value={passengerClass}
                    disabled={isPredicting}
                    onValueChange={(value) => {
                      setPassengerClass(value);
                      setPrediction(null);
                    }}
                  >
                    <SelectTrigger id="titanic-class" className={fieldClassName}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1등석</SelectItem>
                      <SelectItem value="2">2등석</SelectItem>
                      <SelectItem value="3">3등석</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="submit"
                  disabled={isPredicting}
                  className="h-10 w-full bg-primary text-primary-foreground hover:bg-primary/85 focus-visible:border-ring focus-visible:ring-ring/50"
                >
                  {isPredicting ? "예측 중..." : "생존 예측하기"}
                </Button>
              </form>

              {predictError && (
                <p role="alert" className="mt-2 text-xs text-rose-400">
                  {predictError}
                </p>
              )}
              <div
                aria-live="polite"
                className="mt-2 rounded-xl border border-border p-3 text-center"
              >
                <p className="text-xs text-muted-foreground">예측 결과</p>
                {prediction ? (
                  <p
                    className={`mt-1 text-2xl font-bold ${
                      prediction.survived === 1
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {prediction.survived === 1 ? "생존" : "사망"}
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {isPredicting
                      ? "예측하고 있습니다."
                      : "정보를 입력하고 생존 예측하기를 눌러 주세요."}
                  </p>
                )}
              </div>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                train.csv의 성별, 나이, 객실 등급으로 학습한 XGBoost 모델의
                예측입니다. 04와 사용하는 피처가 달라 정확도도 다릅니다.
              </p>
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}
