"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchJson } from "@/lib/api";

// 백엔드 AlgorithmScore / LearningResult(Pydantic) 응답 구조와 동일합니다.
type TitanicAlgorithmScore = {
  name: string;
  accuracy: number;
  is_best: boolean;
};
type TitanicLearningResult = {
  train_count: number;
  baseline_accuracy: number;
  scores: TitanicAlgorithmScore[];
};

// 화면 표시용 알고리즘 이름입니다.
const ALGORITHM_LABELS: Record<string, string> = {
  DecisionTree: "Decision Tree",
  RandomForest: "Random Forest",
  LogisticRegression: "Logistic Regression",
  NaiveBayes: "Naive Bayes",
};

const cellClassName = "border-r border-border px-3 py-2 last:border-r-0";

export function TitanicModelTraining() {
  const [isTraining, setIsTraining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TitanicLearningResult | null>(null);

  function handleTrain() {
    setIsTraining(true);
    setError(null);
    setResult(null);
    fetchJson<TitanicLearningResult>("/titanic/learning", { method: "POST" })
      .then(setResult)
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : "모델을 학습하지 못했습니다."
        )
      )
      .finally(() => setIsTraining(false));
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">알고리즘 성능 비교</h3>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            정확도 · train.csv 5겹 교차검증 평균
          </p>
        </div>
        <Button
          type="button"
          onClick={handleTrain}
          disabled={isTraining}
          className="h-10 bg-primary px-6 text-primary-foreground hover:bg-primary/85 focus-visible:border-ring focus-visible:ring-ring/50"
        >
          {isTraining ? "학습 중..." : result ? "다시 학습" : "모델 학습 시작"}
        </Button>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-xs text-rose-400">
          {error}
        </p>
      )}

      <div aria-live="polite" aria-busy={isTraining}>
        {!result && !error && (
          <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            {isTraining
              ? "알고리즘을 학습하고 있습니다. 잠시만 기다려 주세요."
              : "모델 학습 시작을 누르면 알고리즘별 정확도를 비교합니다."}
          </p>
        )}
        {result && (
          <>
            <Table className="mt-5 border border-border text-sm">
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className={`${cellClassName} text-center text-foreground`}>
                    알고리즘
                  </TableHead>
                  <TableHead className={`${cellClassName} text-center text-foreground`}>
                    정확도 (5겹 교차검증)
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.scores.map((item) => (
                  <TableRow
                    key={item.name}
                    className="border-border hover:bg-muted/50"
                  >
                    <TableCell className={cellClassName}>
                      {ALGORITHM_LABELS[item.name] ?? item.name}
                    </TableCell>
                    <TableCell
                      className={`${cellClassName} ${
                        item.is_best ? "font-bold" : ""
                      }`}
                    >
                      {item.accuracy.toFixed(1)}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              학습 데이터 {result.train_count}명 기준입니다. 모두 사망으로
              예측했을 때의 정확도는 {result.baseline_accuracy}%입니다.
            </p>
          </>
        )}
      </div>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        객실 등급, 성별, 호칭, 나이대, 운임 밴드, 탑승 항구를 사용하며 02에서
        고른 전처리 방법은 반영되지 않습니다.
      </p>
    </div>
  );
}
