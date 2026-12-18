import type { ReactNode } from "react";
import {
  BarChart3,
  Cctv,
  ExternalLink,
  Folder,
  Layers,
  ListChecks,
  Network,
  ShieldAlert,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SeoulCorrelation } from "@/components/seoul-correlation";
import { SeoulHeatmap } from "@/components/seoul-heatmap";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// 본문에 들어가는 설명입니다. 화면에 보여 줄 데이터는 각 보고서 컴포넌트가 백엔드에서 가져옵니다.

function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-4 rounded-xl border bg-muted/40 p-4 text-sm">
      <p className="font-bold">{title}</p>
      <div className="mt-1 text-muted-foreground">{children}</div>
    </div>
  );
}

function SimpleTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <Table className="mt-3">
      <TableHeader>
        <TableRow>
          {headers.map((header) => (
            <TableHead key={header}>{header}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row[0]}>
            {row.map((cell, index) => (
              <TableCell key={index} className="whitespace-normal">
                {cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const DATA_SOURCES = [
  {
    icon: ShieldAlert,
    category: "안전",
    title: "서울시 5대 범죄 발생현황",
    file: "crime.csv",
    url: "https://data.seoul.go.kr/bsp/wgs/dataView/data300View/481.do",
    description:
      "자치구별 살인·강도·강간·강제추행·절도·폭력의 발생 건수와 검거 건수를 연도별로 담고 있습니다.",
    tags: ["5대 범죄", "발생·검거", "2014~2021년"],
  },
  {
    icon: Cctv,
    category: "일반행정",
    title: "서울시 자치구별 CCTV 설치현황",
    file: "cctv.xlsx",
    url: "https://data.seoul.go.kr/dataList/OA-21097/F/1/datasetView.do",
    description:
      "범죄 예방과 수사를 위해 자치구에 설치한 CCTV 대수를 연도별 누적값으로 담고 있습니다.",
    tags: ["범죄예방 수사용", "자치구별", "2015~2025년"],
  },
  {
    icon: Users,
    category: "인구/가구",
    title: "서울시 주민등록 인구 통계",
    file: "population.csv",
    url: "https://data.seoul.go.kr/bsp/wgs/dataView/data300View/109.do",
    description:
      "자치구별 세대 수와 남녀 인구수를 연도별로 담고 있어 인구 대비 지표를 계산할 때 사용합니다.",
    tags: ["세대 수", "성별 인구", "1991~2025년"],
  },
];

export function DataCollectionSection() {
  return (
    <>
      <div className="mt-3 grid gap-4 md:grid-cols-3">
        {DATA_SOURCES.map((source) => (
          <section key={source.file} className="flex flex-col overflow-hidden rounded-xl border">
            <div className="flex h-32 items-center justify-center bg-muted/50">
              <span className="flex size-20 items-center justify-center rounded-full border bg-card">
                <source.icon aria-hidden="true" className="size-9" />
              </span>
            </div>
            <div className="flex flex-1 flex-col p-4 text-center">
              <p className="text-xs text-muted-foreground">
                <b className="text-foreground">{source.category}</b> · 서울 데이터 허브
              </p>
              <h3 className="mt-2 font-bold">{source.title}</h3>
              <p className="mt-2 text-left text-sm text-muted-foreground">
                {source.description}
              </p>
              <ul className="mt-3 flex flex-wrap gap-1">
                {source.tags.map((tag) => (
                  <li key={tag} className="rounded-md bg-muted px-2 py-1 text-xs">
                    {tag}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-4">
                <Button asChild variant="outline" size="sm" className="w-full">
                  <a href={source.url} target="_blank" rel="noopener noreferrer">
                    서울 열린데이터광장에서 보기
                    <ExternalLink aria-hidden="true" />
                  </a>
                </Button>
              </div>
            </div>
          </section>
        ))}
      </div>
      <Note title="이 프로젝트에서 사용하는 기준">
        <SimpleTable
          headers={["데이터", "사용 연도", "파일명"]}
          rows={[
            ["범죄", "2021년 (자료의 마지막 연도)", "crime.csv"],
            ["CCTV", "2025년 누적", "cctv.xlsx"],
            ["인구", "2025년 (범죄율은 같은 해 인구)", "population.csv"],
          ]}
        />
      </Note>
    </>
  );
}

const SOURCE_NODES = [
  { icon: ShieldAlert, name: "Crime", detail: "범죄 현황" },
  { icon: Cctv, name: "CCTV", detail: "설치 현황" },
  { icon: Users, name: "Population", detail: "등록인구" },
];

const ANALYSIS_TARGETS = ["범죄 발생률", "범죄 검거율", "인구 대비 CCTV 비율", "CCTV와 범죄의 상관관계"];

const DATA_PROFILES = [
  {
    icon: ShieldAlert,
    name: "Crime · 범죄 현황",
    rows: [
      ["기간", "2014~2021년"],
      ["크기", "1,000행 × 5열"],
      ["행 구분 기준", "기준년 · 시군구 · 범죄별"],
      ["주요 수치", "발생(건), 검거(건)"],
      ["결측값", "발생 1개 · 검거 2개"],
      ["중복 행", "0행"],
    ],
    note: "2021년 125행을 자치구별로 묶어 5개 범죄 유형의 발생 건수와 검거 건수를 각각 더합니다.",
    total: ["2021년 서울시 합계", "발생 80,445건 · 검거 58,012건"],
  },
  {
    icon: Cctv,
    name: "CCTV · 설치 현황",
    rows: [
      ["기간", "2015~2025년"],
      ["크기", "25행 × 13열"],
      ["행 구분 기준", "구분(자치구)"],
      ["주요 수치", "연도별 누적 설치 대수"],
      ["결측값", "없음"],
      ["중복 행", "0행"],
    ],
    note: "위쪽 제목 줄과 ‘계’ 행, 하단 주석을 제외한 25개 구의 자료입니다. 매년 누적된 값이므로 2025년 열만 사용합니다.",
    total: ["2025년 서울시 합계", "누적 108,947대"],
  },
  {
    icon: Users,
    name: "Population · 등록인구",
    rows: [
      ["기간", "1991~2025년"],
      ["크기", "898행 × 7열"],
      ["행 구분 기준", "통계연도 · 구명"],
      ["주요 수치", "세대수, 인구수, 남녀 인구수"],
      ["결측값", "없음"],
      ["중복 행", "0행"],
    ],
    note: "2025년 26행에서 서울시 합계인 ‘계’를 빼고 25개 구의 인구수를 사용합니다. 1991~1994년은 구가 23개뿐입니다.",
    total: ["2025년 서울시 합계", "등록인구 9,579,177명"],
  },
];

export function DataExplorationSection() {
  return (
    <>
      <h3 className="mt-3 font-bold">최종 프로젝트 데이터 분석 구조</h3>
      <div className="mt-3 rounded-xl border p-4 text-center text-sm">
        <ul className="grid gap-3 sm:grid-cols-3">
          {SOURCE_NODES.map((node) => (
            <li key={node.name} className="rounded-xl bg-[#eef3fb] p-4">
              <node.icon aria-hidden="true" className="mx-auto size-4 text-[#2f5fa7]" />
              <p className="mt-2 font-bold">{node.name}</p>
              <p className="text-xs text-muted-foreground">{node.detail}</p>
            </li>
          ))}
        </ul>
        <p aria-hidden="true" className="my-2 text-muted-foreground">
          ↓
        </p>
        <p className="font-bold">Data Preprocessing</p>
        <p className="text-xs text-muted-foreground">컬럼 정리 · 자치구 이름 통일 · 결측치 처리</p>
        <p aria-hidden="true" className="my-2 text-muted-foreground">
          ↓
        </p>
        <div className="rounded-xl bg-muted p-4">
          <p className="font-bold">Data Merge</p>
          <p className="text-xs text-muted-foreground">자치구를 공통 키로 병합</p>
          <code className="mt-2 inline-block rounded-md bg-card px-2 py-1 text-xs">
            pd.merge(crime, cctv, on=&quot;district&quot;).merge(population, on=&quot;district&quot;)
          </code>
        </div>
        <p aria-hidden="true" className="my-2 text-muted-foreground">
          ↓
        </p>
        <div className="rounded-xl bg-[#eaf5ee] p-4">
          <p className="font-bold">서울시 범죄 데이터 분석</p>
          <p className="text-xs text-muted-foreground">25개 자치구 통합 데이터</p>
        </div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {ANALYSIS_TARGETS.map((target) => (
            <li key={target} className="rounded-lg border px-3 py-2 text-xs">
              {target}
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        세 자료에서 필요한 연도를 고른 뒤 자치구 이름을 맞추고 각 자료를 자치구당 한 행으로 정리합니다.
        자치구명(district)으로 병합한 뒤 25개 구가 한 번씩 나오는지 확인하세요.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        <b className="text-foreground">해석할 때 주의하세요.</b> 범죄 통계의 자치구는 사건 발생 위치가 아니라
        통계를 집계한 기준입니다. CCTV 설치 대수와 범죄 발생 사이에 상관관계가 있어도 인과관계를 단정할 수
        없습니다.
      </p>

      <h3 className="mt-6 font-bold">데이터별 프로파일링</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        범죄 자료는 2021년까지만 있어 2021년을, CCTV와 인구는 가장 최근인 2025년을 사용합니다. 지역 열에
        자치구가 있으면 04로, 경찰서 이름만 있다면 03으로 이동하세요.
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {DATA_PROFILES.map((profile) => (
          <section key={profile.name} className="flex flex-col rounded-xl border p-4 text-sm">
            <h4 className="flex items-center gap-2 font-bold">
              <profile.icon aria-hidden="true" className="size-4" />
              {profile.name}
            </h4>
            <dl className="mt-3 divide-y">
              {profile.rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-2 py-1.5 text-xs">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">{profile.note}</p>
            <div className="mt-auto pt-3">
              <div className="rounded-lg bg-muted p-3">
                <p className="text-[11px] text-muted-foreground">{profile.total[0]}</p>
                <p className="font-bold">{profile.total[1]}</p>
              </div>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

const ANALYSIS_FLOW: [string, string, boolean][] = [
  ["Extract", "범죄·CCTV·인구 자료 수집 (01)", false],
  ["Preprocessing", "원본 데이터 전처리 (04)", false],
  ["Geocoding", "Google Geocoding API로 경찰서 위치 조회", true],
  ["Aggregation", "경찰서별 데이터를 자치구별로 집계", true],
  ["Integration", "자치구 이름으로 세 자료 병합 (_merged.csv)", false],
  ["Analysis", "통계 및 상관관계 분석 (05)", false],
  ["Optimization", "2027년 CCTV 최적 배분 (08)", false],
  ["Visualization", "지도와 분석 결과 출력 (09)", false],
];

export function GeocodingSection() {
  return (
    <>
      <p className="mt-3 text-sm text-muted-foreground">
        경찰서별로 집계된 범죄 자료에 경찰서 이름만 있다면, 먼저 주소를 찾아 어느 자치구인지 확인해야
        합니다. 주소를 위도와 경도로 바꾸는 과정을 <b className="text-foreground">지오코딩(Geocoding)</b>
        이라고 합니다. 이번 자료는 이미 자치구 열이 있으므로, 위치 조회를 건너뛰고 04에서 전처리를 진행해도
        됩니다.
      </p>

      <h3 className="mt-6 font-bold">1. Google Maps API의 역할</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        이 프로젝트는 경찰서 이름이나 공식 주소를 Geocoding API에 보내 위도·경도와 주소를 받습니다. 이름만
        알고 주소가 없는 장소를 넓게 찾아야 한다면 Places API의 Text Search를 쓸 수 있습니다.
      </p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <SimpleTable
          headers={["데이터", "예시"]}
          rows={[
            ["경찰서 명칭", "서울강남경찰서"],
            ["주소", "강남구 테헤란로114길 11"],
            ["위도", "37.5094352"],
            ["경도", "127.0669578"],
            ["자치구", "강남구"],
          ]}
        />
        <SimpleTable
          headers={["기술", "역할"]}
          rows={[
            ["Google Geocoding API", "경찰서 이름·주소를 위도·경도로 변환 (사용 중)"],
            ["Google Places API", "이름으로 장소 검색 (선택, 사용하지 않음)"],
            ["Pandas", "자료를 자치구별로 집계·병합"],
            ["SVG 지도 (Next.js)", "분석 결과를 지도에 시각화"],
          ]}
        />
      </div>

      <h3 className="mt-6 font-bold">2. 경찰서별 자료의 분석 흐름</h3>
      <ol className="mt-3 grid gap-1 rounded-xl border p-3 text-sm">
        {ANALYSIS_FLOW.map(([stage, detail, highlight], index) => (
          <li key={stage} className="grid gap-1">
            {index > 0 ? (
              <span aria-hidden="true" className="text-center text-xs text-muted-foreground">
                ↓
              </span>
            ) : null}
            <div
              className={`grid grid-cols-[10rem_1fr] rounded-lg px-3 py-2 ${
                highlight ? "bg-[#e3ece8] text-[#1d6b5c]" : ""
              }`}
            >
              <b>{stage}</b>
              <span>{detail}</span>
            </div>
          </li>
        ))}
      </ol>

      <h3 className="mt-6 font-bold">3. 조회 방법 (gmap_service.py)</h3>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
        <li>crime.csv의 자치구 이름으로 경찰서 이름을 만듭니다. 예: 강남구 → 서울강남경찰서</li>
        <li>중구는 ‘서울중부경찰서’로 바꿉니다.</li>
        <li>이름으로 찾으면 다른 장소가 나오는 5개 구는 공식 주소로 검색합니다.</li>
        <li>검색된 주소에 해당 자치구 이름이 없으면 오류로 처리합니다.</li>
        <li>
          결과는 <code>police_station.csv</code>에 저장해 두어, 화면을 볼 때마다 API를 호출하지 않습니다.
        </li>
      </ol>

      <div className="mt-4 rounded-xl border bg-muted/40 p-4 text-sm">
        <p className="font-bold">실습 전 확인할 사항</p>
        <p className="mt-2 text-muted-foreground">
          <b className="text-foreground">집계 기준</b> · 서울시 5대 범죄 통계는 관할 경찰서가 아니라 자치구
          기준으로 제공됩니다. 경찰서 좌표는 지도 위 표시용이며 실제 사건 발생 위치가 아닙니다. 외부 API를
          교체하는 방법은 06의 Adapter 설계를 참고하세요.
        </p>
        <p className="mt-2 text-muted-foreground">
          <b className="text-foreground">API 키와 비용</b> · API 키는 백엔드 환경변수{" "}
          <code>GOOGLE_MAPS_API_KEY</code>로만 읽고 프론트엔드에는 두지 않습니다. 이 화면은 API를 호출하지
          않습니다. 직접 실행하려면 Google Cloud 결제 설정이 필요하므로, 무료 한도와 요금은 실습 전에 공식
          요금표에서 확인하세요.
        </p>
      </div>
    </>
  );
}

const PREPROCESSING_STATS = [
  ["기준연도 (범죄 · 인구·CCTV)", "2021년 · 2025년"],
  ["병합 결과", "25개 구"],
  ["누락된 구", "0개"],
  ["중복된 구", "0개"],
];

const SONGPA_EXAMPLE = [
  ["발생", "4,714건"],
  ["검거", "3,266건"],
  ["CCTV(2025)", "4,269대"],
  ["인구(2025)", "649,759명"],
];

const INDICATORS = [
  ["CCTV 밀도", "설치 대수 ÷ 인구 × 10,000", "송파구 · 인구 1만 명당 65.70대"],
  ["범죄 발생률", "발생 건수 ÷ 같은 해 인구 × 10,000", "송파구 · 4,714 ÷ 663,965(2021) × 10,000 = 71.0건"],
  ["전체 검거율", "검거 건수 합 ÷ 발생 건수 합 × 100", "송파구 · 3,266 ÷ 4,714 × 100 ≈ 69.28%"],
  ["유형별 발생 지수", "발생 건수 ÷ 해당 유형의 25개 구 최댓값 × 100", "송파구 · 강도 7건 ÷ 25건 × 100 = 28.0"],
];

export function PreprocessingSection() {
  return (
    <>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {PREPROCESSING_STATS.map(([label, value]) => (
          <div key={label} className="rounded-xl border p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-2 font-bold">{value}</p>
          </div>
        ))}
      </div>

      <h3 className="mt-6 font-bold">1. 자료마다 한 행이 뜻하는 범위 맞추기</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        범죄 자료는 마지막 연도인 2021년을, CCTV와 인구는 가장 최근인 2025년을 씁니다. 범죄 자료를 그대로
        병합하면 같은 구의 인구와 CCTV 대수가 다섯 번씩 반복되므로, 먼저 자치구당 한 행으로 정리합니다.
      </p>
      <SimpleTable
        headers={["자료", "대상", "지역 열", "처리 방법"]}
        rows={[
          ["범죄", "125행 (2021년)", "시군구", "자치구별 5개 범죄 유형을 열로 펼치고 발생·검거 건수를 구분합니다."],
          ["CCTV", "26행 (계 포함)", "구분", "‘계’ 행과 하단 주석을 제외하고 2025년 누적 설치 대수만 남깁니다."],
          ["인구", "26행 (2025년)", "구명", "서울시 합계 ‘계’를 빼고 자치구별 인구수 25개를 남깁니다."],
        ]}
      />

      <h3 className="mt-6 font-bold">2. 병합 전에 결측과 중복 확인하기</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        세 자료의 지역 열을 district로 통일하고 앞뒤 공백을 지웁니다. 숫자에 쉼표가 있으면 제거한 뒤
        숫자형으로 바꿉니다. 빈칸은 0건과 구분하고, 같은 연도·구·범죄 유형이 두 번 나오면 원본을
        확인합니다.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        전체 범죄 자료 1,000행에서 빈칸은 3개입니다. 2020년 도봉구 살인의 발생·검거와 2017년 중구 살인의
        검거입니다. 2021년에는 25개 구 모두 5개 유형의 발생·검거 건수가 있어 값을 대체하지 않았고, 중복된
        행도 없습니다.
      </p>
      <div className="mt-3 rounded-xl border p-4">
        <p className="text-sm font-bold">병합 예시 · 송파구</p>
        <p className="mt-2 text-sm text-muted-foreground">
          강간·강제추행 247건 + 강도 7건 + 살인 3건 + 절도 2,024건 + 폭력 2,433건
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
          {SONGPA_EXAMPLE.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <h3 className="mt-6 font-bold">3. 05에서 비교할 지표 만들기</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {INDICATORS.map(([name, formula, example]) => (
          <div key={name} className="rounded-xl border p-4 text-sm">
            <p className="flex items-center gap-1 font-bold">
              <BarChart3 aria-hidden="true" className="size-4" />
              {name}
            </p>
            <p className="mt-1">{formula}</p>
            <p className="mt-1 text-xs text-muted-foreground">{example}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        발생 지수는 범죄 유형별 규모 차이를 줄이기 위한 값으로, 인구를 반영한 발생률과는 다릅니다. 검거율은
        발생 건수가 0이면 계산하지 않고, 100%를 넘더라도 원래 값을 보존합니다.
      </p>
    </>
  );
}

const BACKEND_FOLDERS: [string, string[]][] = [
  ["builder", ["allocation_builder.py"]],
  [
    "strategy",
    [
      "allocation_strategy.py",
      "equal_strategy.py",
      "proportional_strategy.py",
      "weighted_strategy.py",
      "greedy_strategy.py",
      "integer_programming_strategy.py",
    ],
  ],
  [
    "handler",
    ["allocation_handler.py", "budget_handler.py", "constraint_handler.py", "fairness_handler.py"],
  ],
  ["model", ["seoul_model.py", "allocation_request.py", "allocation_result.py"]],
  ["service", ["analysis_service.py", "allocation_service.py", "seoul_service.py"]],
  ["controller", ["seoul_controller.py"]],
];

const FACADE_STEPS = [
  {
    icon: SlidersHorizontal,
    name: "Builder",
    role: "배분 조건 구성",
    detail: "구별 치안 수요와 총 1,000대, 구별 10~150대 조건을 하나의 요청으로 묶습니다.",
  },
  {
    icon: Network,
    name: "Strategy",
    role: "배분 알고리즘 실행",
    detail: "균등 배분이나 인구 비례 배분 등 선택한 방식으로 구별 대수를 계산합니다.",
  },
  {
    icon: ListChecks,
    name: "Handler",
    role: "제약조건 검증",
    detail: "배분안이 예산과 자치구별 제한, 형평성 기준을 충족하는지 확인합니다.",
  },
];

const ADAPTER_TREE = `backend/seoul/
├── adapter/
│   ├── geocoding_adapter.py
│   └── google_maps_adapter.py
└── service/
    ├── extract_service.py
    ├── preprocessing_service.py
    ├── geocoding_service.py
    ├── aggregation_service.py
    └── visualization_service.py`;

export function ArchitectureSection() {
  return (
    <>
      <div className="mt-3 grid gap-4 md:grid-cols-[2fr_3fr]">
        <section className="rounded-xl border p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <Folder aria-hidden="true" className="size-4" />
            백엔드 폴더 설계안
          </h3>
          <div className="mt-3 font-mono text-xs">
            <p className="font-bold">backend/seoul/</p>
            <ul className="mt-2 ml-1 space-y-2 border-l pl-3">
              {BACKEND_FOLDERS.map(([folder, files]) => (
                <li key={folder}>
                  <p className="font-bold">
                    <span aria-hidden="true" className="mr-1 text-[#1d6b5c]">
                      ▼
                    </span>
                    {folder}/
                  </p>
                  <ul className="mt-1 ml-1 border-l pl-4 text-muted-foreground">
                    {files.map((file) => (
                      <li key={file}>{file}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="rounded-xl border p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <Layers aria-hidden="true" className="size-4" />
            호출 흐름
          </h3>
          <ol className="mt-3 grid gap-1 text-center text-sm">
            <li className="rounded-xl bg-muted p-3 font-medium">Next.js</li>
            <li aria-hidden="true" className="text-xs text-muted-foreground">
              ↓
            </li>
            <li className="rounded-xl border p-3">
              <p className="font-medium">SeoulController</p>
              <p className="text-xs text-muted-foreground">API 요청 및 응답</p>
            </li>
            <li aria-hidden="true" className="text-xs text-muted-foreground">
              ↓
            </li>
            <li className="rounded-xl bg-[#e3ece8] p-3">
              <p className="font-medium text-[#1d6b5c]">SeoulService · Facade</p>
              <p className="text-xs">하나의 요청을 받아 조건 구성부터 결과 검증까지 조율합니다.</p>
            </li>
          </ol>
          <ul className="mt-2 ml-8 space-y-2 border-l pl-4 text-sm">
            {FACADE_STEPS.map((step) => (
              <li key={step.name} className="relative rounded-xl border p-3">
                <span aria-hidden="true" className="absolute top-1/2 -left-4 w-4 border-t" />
                <p className="flex items-center gap-2">
                  <step.icon aria-hidden="true" className="size-3.5" />
                  <b>{step.name}</b>
                  <span className="text-muted-foreground">{step.role}</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{step.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-4 rounded-xl border p-4">
        <h3 className="text-sm font-bold">
          03 선택 실습을 연결할 때 · <span className="font-normal">Adapter</span>
        </h3>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <pre className="overflow-x-auto rounded-xl bg-[#1e1e1e] p-4 text-xs leading-relaxed text-[#d4d4d4]">
            {ADAPTER_TREE}
          </pre>
          <p className="text-sm text-muted-foreground">
            경찰서 이름으로 위치를 조회할 때만 이 파일들을 추가합니다. GeocodingService는 GeocodingAdapter에
            조회를 요청하고, GoogleMapsAdapter는 결과를 주소·위도·경도로 정리합니다. 지금은
            gmap_service.py 하나가 이 역할을 맡고 있습니다. 카카오맵이나 네이버 지도로 바꿀 때도 어댑터만
            교체하면 집계와 배분 로직은 그대로 유지할 수 있습니다.
          </p>
        </div>
      </section>
    </>
  );
}

export function PendingSection() {
  return <p className="mt-3 text-sm text-muted-foreground">준비 중입니다.</p>;
}

const ALGORITHMS = [
  ["Equal Allocation", "equal", "25개 구에 같은 대수를 나눕니다.", "초급"],
  ["Proportional Allocation", "proportional", "인구나 범죄 건수 같은 지표에 비례해 나눕니다.", "초급"],
  ["Weighted Allocation", "weighted", "여러 지표에 가중치를 주어 합친 점수로 나눕니다.", "초급"],
  ["Greedy Algorithm", "greedy", "한 대씩, 추가 효과가 가장 큰 구에 먼저 배분합니다.", "중급"],
  ["Integer Programming", "integer_programming", "정수 단위로 제약조건을 지키며 목적함수를 최대화합니다.", "중급"],
  ["Genetic Algorithm", "genetic", "여러 배분안을 교차·변이시키며 복수 목적을 함께 탐색합니다.", "고급"],
];

function Sum({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 align-middle">
      <span className="inline-flex flex-col items-center leading-none">
        <span className="text-[10px]">25</span>
        <span className="text-3xl">∑</span>
        <span className="text-[10px]">i = 1</span>
      </span>
      {children}
    </span>
  );
}

function X({ index = "i" }: { index?: string }) {
  return (
    <span className="font-serif italic">
      x<sub>{index}</sub>
    </span>
  );
}

export function StrategyAlgorithmSection() {
  return (
    <>
      <Table className="mt-3">
        <TableHeader>
          <TableRow>
            <TableHead>알고리즘</TableHead>
            <TableHead>설명</TableHead>
            <TableHead>난이도</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ALGORITHMS.map(([name, file, description, level]) => (
            <TableRow key={name}>
              <TableCell>
                <p className="font-bold">{name}</p>
                <p className="text-xs text-muted-foreground">{file}_strategy.py</p>
              </TableCell>
              <TableCell className="whitespace-normal">{description}</TableCell>
              <TableCell>{level}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="mt-2 text-xs text-muted-foreground">
        여섯 전략 모두 시뮬레이션 설정(09)에서 고를 수 있습니다. 탐욕·정수계획·유전 전략은 예상 검거율을
        최대화하고, 균등·비례·가중치 전략은 정해진 규칙으로 나눕니다.
      </p>

      <Note title="이 프로젝트의 핵심 알고리즘: 정수계획법(Integer Programming)">
        CCTV는 한 대씩만 설치할 수 있고, 전체 1,000대와 자치구별 최소·최대 대수를 동시에 지켜야 하므로
        정수 변수와 제약조건을 그대로 표현할 수 있는 정수계획법이 가장 잘 맞습니다.
      </Note>

      <h3 className="mt-6 font-bold">수학적 최적화 모델</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        서울 25개 자치구에 새로 설치할 CCTV 대수를 각각 <X index="1" />, <X index="2" />, …,{" "}
        <X index="25" />로 둡니다.
      </p>

      <div className="mt-3 rounded-xl border p-4">
        <p className="text-sm font-bold">제약조건</p>
        <div className="mt-3 grid justify-center gap-3 text-center">
          <p>
            <Sum>
              <X /> = 1,000
            </Sum>
          </p>
          <p>
            10 ≤ <X /> ≤ 150, &nbsp;&nbsp;
            <X /> ∈ ℤ
          </p>
        </div>
      </div>

      <div className="mt-3 rounded-xl border p-4">
        <p className="text-sm font-bold">목적함수</p>
        <p className="mt-3 text-center">
          Maximize{" "}
          <Sum>
            <span className="font-serif italic">
              d<sub>i</sub> · x<sub>i</sub>
            </span>
          </Sum>
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          <span className="font-serif italic">
            d<sub>i</sub>
          </span>
          는 자치구의 치안 수요입니다. 실습에서는 2021년 인구 1만 명당 5대 범죄 발생 건수를 씁니다.
        </p>
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        이 모델을 풀면 먼저 25개 구에 10대씩 250대를 배분하고, 남은 750대를 수요가 높은 구부터 150대까지
        채웁니다. 중구(217.1)·종로구(176.3)·강남구(114.3)·영등포구(104.2)·용산구(100.3)가 150대를 받고
        금천구(99.6)가 60대를 받습니다. 목적함수가 선형이라 결과가 상위 구에 몰리므로, 설치할수록 효과가 줄어드는
        체감 효과를 반영하려면 오목 함수나 가중치 조정이 필요합니다.
      </p>
    </>
  );
}

const DESIGN_PATTERNS = [
  ["Strategy", "CCTV 배분 알고리즘 교체", "필수"],
  ["Builder", "연도·설치 대수·최소·최대 대수를 단계별로 조립", "필수"],
  ["Chain of Responsibility", "배분 조건을 차례로 검증(예산 → 제약 → 형평성)", "추천"],
  ["Facade", "자료 읽기·조건 조립·배분 실행을 SeoulService 하나로 감춤", "추천"],
  ["Template Method", "배분 알고리즘의 공통 실행 순서 고정", "추천"],
  ["Command", "배분 시뮬레이션 실행과 이력 관리", "선택"],
];

const PATTERN_FLOW: { title: string; detail: string; tone: string; options?: string[] }[] = [
  { title: "사용자 질문", detail: "“치안 수요에 맞춰 CCTV 1,000대를 어떻게 나눌까?”", tone: "bg-card" },
  { title: "Builder", detail: "설치 대수 · 연도 · 최소 · 최대 대수로 배분 조건 조립", tone: "bg-[#eef3fb]" },
  { title: "Facade — SeoulService", detail: "자료 읽기와 배분 흐름을 하나의 창구로 제공", tone: "bg-card" },
  {
    title: "Strategy",
    detail: "배분 전략 선택",
    tone: "bg-[#eef3fb]",
    options: ["균등 배분", "비례 배분", "가중치 배분", "탐욕 알고리즘", "정수계획법", "유전 알고리즘"],
  },
  { title: "Chain of Responsibility", detail: "예산 검증 → 제약 검증 → 형평성 검증", tone: "bg-card" },
  { title: "최적화 결과", detail: "25개 자치구별 신규 CCTV 배분안", tone: "bg-[#eaf5ee]" },
];

const BUILDER_EXAMPLE = `request = (
    AllocationBuilder()
    .set_year(2027)
    .set_total_cctv(1000)
    .set_minimum_per_district(10)
    .set_maximum_per_district(150)
    .set_objective("maximize_demand_coverage")
    .set_districts(districts)
    .build()
)`;

export function DesignPatternSection() {
  return (
    <>
      <Table className="mt-3">
        <TableHeader>
          <TableRow>
            <TableHead>디자인 패턴</TableHead>
            <TableHead>적용 대상</TableHead>
            <TableHead>우선순위</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {DESIGN_PATTERNS.map(([name, target, priority]) => (
            <TableRow key={name}>
              <TableCell className="font-bold">{name}</TableCell>
              <TableCell className="whitespace-normal text-muted-foreground">{target}</TableCell>
              <TableCell>{priority}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <h3 className="mt-6 font-bold">디자인 패턴 결합 구조</h3>
      <ol className="mt-3 grid gap-1 rounded-xl border p-3 text-center text-sm">
        {PATTERN_FLOW.map((step, index) => (
          <li key={step.title} className="grid gap-1">
            {index > 0 ? (
              <span aria-hidden="true" className="text-muted-foreground">
                ↓
              </span>
            ) : null}
            <div className={`rounded-xl border p-3 ${step.tone}`}>
              <p className="font-bold">{step.title}</p>
              <p className="text-xs text-muted-foreground">{step.detail}</p>
              {step.options ? (
                <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {step.options.map((option) => (
                    <li key={option} className="rounded-lg bg-card px-2 py-1.5 text-xs">
                      {option}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      <h3 className="mt-6 font-bold">Builder 패턴 적용 예시</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        배분 조건은 backend/seoul/builder/allocation_builder.py의 AllocationBuilder로 한 단계씩 조립합니다.
      </p>
      <div className="mt-3 overflow-hidden rounded-xl bg-[#1e1e1e] text-sm text-[#d4d4d4]">
        <p className="border-b border-white/10 px-4 py-2 text-xs font-bold text-white">&lt;/&gt; Python</p>
        <pre className="overflow-x-auto p-4">
          <code>{BUILDER_EXAMPLE}</code>
        </pre>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">이 요청 하나에 다음 조건이 담깁니다.</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        <li>2027년에 CCTV 1,000대를 새로 배분합니다.</li>
        <li>모든 자치구에 최소 10대를 배분합니다.</li>
        <li>한 자치구에 최대 150대까지만 배분합니다.</li>
        <li>치안 수요를 최대한 채우는 것을 목표로 합니다.</li>
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">
        build()는 빠진 값이 있거나 최소 대수가 최대 대수보다 크면 ValueError를 발생시킵니다. 25개 구에
        최소 대수를 주고도 1,000대를 채울 수 있는지 같은 배분 가능성은 Chain of Responsibility 단계에서
        확인합니다.
      </p>
    </>
  );
}

export function DistrictComparisonSection() {
  return (
    <>
      <h3 className="mt-3 font-bold">1. 산점도로 상관관계 읽기</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        서울 25개 자치구의 2021년 범죄와 2025년 인구·CCTV 지표를 비교합니다. 점 하나는 자치구 한 곳, 선은
        선형 회귀선, 음영은 95% 신뢰구간입니다.
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        피어슨 상관계수 r이 +1에 가까우면 두 값이 함께 커지고, -1에 가까우면 한쪽이 커질 때 다른 쪽은
        작아집니다. 0에 가까우면 직선 관계가 약하다는 뜻입니다.
      </p>
      <SeoulCorrelation />
      <p className="mt-3 text-sm text-muted-foreground">
        <b className="text-foreground">상관관계와 인과관계</b> · CCTV가 많은 구에서 범죄도 많이
        발생합니다(r = +0.71). 하지만 이는 CCTV가 범죄를 늘렸다는 뜻이 아니라, 유동 인구와 상권이 큰 구에
        CCTV와 범죄가 함께 많기 때문일 수 있습니다. 인구로 보정하면 인구가 많은 구일수록 1만 명당 발생은
        오히려 낮아집니다(r = -0.57).
      </p>

      <h3 className="mt-8 font-bold">2. 히트맵으로 25개 구 비교하기</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        행은 자치구, 열은 범죄 유형입니다. 같은 색 범위를 쓰므로 한눈에 약한 칸을 찾을 수 있고, 버튼을 바꾸면
        검거율과 발생 지수를 번갈아 볼 수 있습니다.
      </p>
      <SeoulHeatmap />
      <p className="mt-3 text-sm text-muted-foreground">
        <b className="text-foreground">종로구 강간·강제추행 검거율 485.3%</b>는 2021년 발생 156건에 검거
        757건이 집계된 결과입니다. 검거 건수에는 이전 연도에 발생한 사건도 포함되므로, 발생이 적은 칸은
        100%를 크게 넘을 수 있습니다. 이런 칸은 비율보다 건수를 함께 확인해야 합니다.
      </p>

      <Note title="어떤 구에 먼저 배분할까?">
        <p>
          서울 전체 5대 범죄 검거율은 72.1%입니다. 영등포구(66.5%)·서초구(66.7%)·마포구(67.2%)는 전체
          검거율이 가장 낮고, 절도 검거율은 서초구(46.0%)·노원구(48.1%)·마포구(48.3%)·영등포구(48.5%)
          순으로 낮습니다.
        </p>
        <p className="mt-1">
          인구 1만 명당 발생은 중구(217.1)와 종로구(176.3)가 가장 높습니다. 발생이 많은 구와 검거가 약한 구
          중 무엇을 우선할지는 08 단원의 목적함수에서 정합니다.
        </p>
      </Note>
    </>
  );
}
