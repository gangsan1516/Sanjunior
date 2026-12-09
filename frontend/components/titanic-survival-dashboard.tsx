import { useEffect, useState, type FormEvent } from "react";
import { Ship } from "lucide-react";
import { getApiBaseUrl } from "@/lib/api";

const modelScores = [
  { name: "Logistic Regression", score: 79 },
  { name: "Decision Tree", score: 77 },
  { name: "Random Forest", score: 82 },
  { name: "KNN", score: 75 },
];

type DatasetSummaryItem = { label: string; value: string };
type TitanicSummary = {
  trainCount: number;
  testCount: number;
  survivorCount: number;
};

const inputClassName =
  "mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#111111] px-3 text-sm text-white focus-visible:outline-2 focus-visible:outline-cyan-300";

export function TitanicSurvivalDashboard() {
  const [gender, setGender] = useState<"female" | "male">("female");
  const [age, setAge] = useState("25");
  const [passengerClass, setPassengerClass] = useState("1");
  const [prediction, setPrediction] = useState("생존");
  const [hasPredicted, setHasPredicted] = useState(false);
  const [datasetSummary, setDatasetSummary] = useState<DatasetSummaryItem[]>(
    []
  );
  const [summaryError, setSummaryError] = useState<string | null>(null);

  useEffect(() => {
    const apiBaseUrl = getApiBaseUrl();
    if (!apiBaseUrl) {
      setSummaryError("백엔드 서버 주소(VITE_API_BASE_URL)가 설정되지 않았습니다.");
      return;
    }

    fetch(`${apiBaseUrl}/titanic/summary`)
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data: Partial<TitanicSummary>) => {
        const { trainCount, testCount, survivorCount } = data;
        if (
          typeof trainCount !== "number" ||
          typeof testCount !== "number" ||
          typeof survivorCount !== "number" ||
          trainCount === 0
        ) {
          throw new Error();
        }
        setDatasetSummary([
          { label: "학습 데이터", value: `${trainCount}명` },
          { label: "테스트 데이터", value: `${testCount}명` },
          { label: "학습 데이터 생존자", value: `${survivorCount}명` },
          {
            label: "생존율",
            value: `${((survivorCount / trainCount) * 100).toFixed(1)}%`,
          },
        ]);
      })
      .catch(() => setSummaryError("데이터 요약을 불러오지 못했습니다."));
  }, []);

  function handlePredict(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ageValue = Number(age);
    const survives =
      gender === "female" || ageValue <= 12 || passengerClass === "1";
    setPrediction(survives ? "생존" : "사망");
    setHasPredicted(true);
  }

  return (
    <section
      aria-labelledby="titanic-survival-title"
      className="min-w-0 rounded-2xl border border-white/15 bg-[#101010] p-4 text-white shadow-xl sm:p-5"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Ship aria-hidden="true" className="size-6 shrink-0" />
          <div className="min-w-0">
            <h1
              id="titanic-survival-title"
              className="text-lg font-semibold leading-tight sm:text-xl"
            >
              타이타닉 생존자 예측
            </h1>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              Titanic · Machine Learning Project
            </p>
          </div>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] text-slate-200">
          실습 프로젝트 01
        </span>
      </header>

      <ol
        aria-label="프로젝트 진행 단계"
        className="mt-4 grid grid-cols-2 gap-3 border-b border-white/15 pb-4 text-xs text-slate-200 sm:grid-cols-4 sm:text-sm"
      >
        <li>1. 데이터 탐색</li>
        <li>2. 전처리</li>
        <li>3. 모델 학습</li>
        <li>4. 생존 예측</li>
      </ol>

      {summaryError && (
        <p role="alert" className="mt-4 text-xs text-rose-400">
          {summaryError}
        </p>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {datasetSummary.map((item) => (
          <div
            key={item.label}
            className="min-w-0 rounded-xl border border-white/15 p-3"
          >
            <dt className="text-xs leading-4 text-slate-300">{item.label}</dt>
            <dd className="mt-1 text-lg font-bold leading-6">{item.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <section className="rounded-xl border border-white/15 p-3 sm:p-4">
          <h2 className="text-sm font-semibold">알고리즘 성능 비교</h2>
          <p className="mt-1 text-xs text-slate-300">정확도 · 예시 데이터</p>
          <ul className="mt-3 space-y-3">
            {modelScores.map((model) => (
              <li key={model.name}>
                <div className="mb-1 flex justify-between gap-2 text-xs">
                  <span>{model.name}</span>
                  <span>{model.score}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`${model.name} 정확도`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={model.score}
                  className="h-2 overflow-hidden rounded-full bg-white/10"
                >
                  <div
                    className="h-full rounded-full bg-slate-400"
                    style={{ width: `${model.score}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-white/15 p-3 sm:p-4">
          <h2 className="text-sm font-semibold">나의 생존 가능성 예측</h2>
          <p className="mt-1 text-xs text-slate-300">
            내가 타이타닉에 탑승했다면?
          </p>
          <form className="mt-3 space-y-2" onSubmit={handlePredict}>
            <label className="block text-xs">
              성별
              <select
                className={inputClassName}
                value={gender}
                onChange={(event) =>
                  setGender(event.target.value === "male" ? "male" : "female")
                }
              >
                <option value="female">여성</option>
                <option value="male">남성</option>
              </select>
            </label>
            <label className="block text-xs">
              나이
              <input
                className={inputClassName}
                type="number"
                min="0"
                max="100"
                value={age}
                onChange={(event) => setAge(event.target.value)}
              />
            </label>
            <label className="block text-xs">
              객실 등급
              <select
                className={inputClassName}
                value={passengerClass}
                onChange={(event) => setPassengerClass(event.target.value)}
              >
                <option value="1">1등석</option>
                <option value="2">2등석</option>
                <option value="3">3등석</option>
              </select>
            </label>
            <button
              type="submit"
              className="h-10 w-full rounded-lg bg-[#283847] text-sm font-medium hover:bg-[#344a5c] focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              생존 예측하기
            </button>
          </form>

          <div
            aria-live="polite"
            className="mt-2 rounded-xl border border-white/15 p-3 text-center"
          >
            <p className="text-xs text-slate-300">
              {hasPredicted ? "더미 예측 결과" : "예측 결과 예시"}
            </p>
            <p
              className={`mt-1 text-2xl font-bold ${
                prediction === "생존" ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {prediction}
            </p>
          </div>
        </section>
      </div>

      <p className="mt-3 text-[11px] leading-4 text-slate-400">
        화면 구성용 더미 데이터이며 백엔드나 실제 머신러닝 모델과 연결되지
        않았습니다.
      </p>
    </section>
  );
}
