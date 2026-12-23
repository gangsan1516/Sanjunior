"use client";

import { useEffect, useState } from "react";
import { fetchJson } from "@/lib/api";
import { useAllocationStore } from "@/stores/allocation-store";

// 백엔드 DistrictMapModel(Pydantic) 응답 구조와 동일합니다.
type DistrictMap = {
  district: string;
  cctv_count: number;
  occurrence_count: number;
  occurrence_per_10k: number;
  arrest_count: number;
  population: number;
  station_name: string;
  station_latitude: number;
  station_longitude: number;
  boundary: [number, number][];
};

// 백엔드 SeoulMapModel(Pydantic) 응답 구조와 동일합니다.
type SeoulMapResponse = {
  district_count: number;
  total_cctv: number;
  total_occurrence: number;
  total_population: number;
  districts: DistrictMap[];
};

type MetricKey =
  | "cctv_count"
  | "occurrence_count"
  | "occurrence_per_10k"
  | "arrest_count"
  | "population"
  | "allocated_cctv";

const METRICS: { key: MetricKey; label: string; unit: string }[] = [
  { key: "cctv_count", label: "CCTV개수(2025)", unit: "대" },
  { key: "occurrence_count", label: "범죄발생건수(2021)", unit: "건" },
  { key: "occurrence_per_10k", label: "인구1만명당범죄(2021)", unit: "건" },
  { key: "arrest_count", label: "검거건수(2021)", unit: "건" },
  { key: "population", label: "인구수(2025)", unit: "명" },
];

// 시뮬레이션 설정에서 전송한 배분 결과가 있을 때만 지도 지표에 추가됩니다.
const ALLOCATION_METRIC = { key: "allocated_cctv" as MetricKey, label: "신규 배분(시뮬레이션)", unit: "대" };

// 어두운 바탕에 맞춘 금색 한 가지 색조입니다. 값이 클수록 밝습니다.
const COLORS = ["#2b2a18", "#5c4d23", "#8f713c", "#c9a45c", "#f8e8bf"];
const WIDTH = 900;
const HEIGHT = 560;
const PADDING = 48;
const LONGITUDES = [126.8, 126.9, 127.0, 127.1, 127.2];
const LATITUDES = [37.5, 37.6, 37.7];

function formatValue(key: MetricKey, value: number) {
  return key === "occurrence_per_10k"
    ? value.toLocaleString("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    : value.toLocaleString("ko-KR");
}

function mixColor(ratio: number) {
  const position = Math.min(Math.max(ratio, 0), 1) * (COLORS.length - 1);
  const index = Math.min(Math.floor(position), COLORS.length - 2);
  const weight = position - index;
  const channels = [1, 3, 5].map((offset) => {
    const from = parseInt(COLORS[index].slice(offset, offset + 2), 16);
    const to = parseInt(COLORS[index + 1].slice(offset, offset + 2), 16);
    return Math.round(from + (to - from) * weight);
  });
  return `rgb(${channels.join(",")})`;
}

// 경도·위도를 SVG 좌표로 바꿉니다. 위도에 맞춰 경도 간격을 줄여 모양이 눌리지 않게 합니다.
function createProjection(districts: DistrictMap[]) {
  const points = districts.flatMap((item) => item.boundary);
  const longitudes = points.map(([longitude]) => longitude);
  const latitudes = points.map(([, latitude]) => latitude);
  const minLongitude = Math.min(...longitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLatitude = Math.min(...latitudes);
  const maxLongitude = Math.max(...longitudes);
  const xScale = Math.cos((((minLatitude + maxLatitude) / 2) * Math.PI) / 180);
  const scale = Math.min(
    (WIDTH - PADDING * 2) / ((maxLongitude - minLongitude) * xScale),
    (HEIGHT - PADDING * 2) / (maxLatitude - minLatitude)
  );
  const offsetX = (WIDTH - (maxLongitude - minLongitude) * xScale * scale) / 2;
  const offsetY = (HEIGHT - (maxLatitude - minLatitude) * scale) / 2;
  return {
    x: (longitude: number) => offsetX + (longitude - minLongitude) * xScale * scale,
    y: (latitude: number) => offsetY + (maxLatitude - latitude) * scale,
  };
}

// 다각형 면적 중심에 구 이름을 놓습니다.
function centroid(points: [number, number][]) {
  let area = 0;
  let x = 0;
  let y = 0;
  points.forEach(([x1, y1], index) => {
    const [x2, y2] = points[(index + 1) % points.length];
    const cross = x1 * y2 - x2 * y1;
    area += cross;
    x += (x1 + x2) * cross;
    y += (y1 + y2) * cross;
  });
  return [x / (3 * area), y / (3 * area)];
}

export function SeoulMap() {
  const [data, setData] = useState<SeoulMapResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ key: MetricKey; resultId: number } | null>(null);
  const allocations = useAllocationStore((state) => state.allocations);
  const resultId = useAllocationStore((state) => state.resultId);
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [showNames, setShowNames] = useState(true);
  const [showStations, setShowStations] = useState(false);

  useEffect(() => {
    fetchJson<SeoulMapResponse>("/seoul-map")
      .then(setData)
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : "서울 지도를 불러오지 못했습니다."
        )
      );
  }, []);

  if (error) {
    return (
      <p role="alert" className="mt-3 text-sm text-destructive">
        {error}
      </p>
    );
  }
  if (!data) {
    return (
      <p role="status" className="mt-3 text-sm text-muted-foreground">
        서울 지도를 불러오는 중입니다.
      </p>
    );
  }

  const metrics = allocations ? [...METRICS, ALLOCATION_METRIC] : METRICS;
  // 새 배분 결과가 오면 사용자가 고른 지표 대신 배분 결과를 먼저 보여 줍니다.
  const metricKey =
    picked && picked.resultId === resultId && metrics.some((item) => item.key === picked.key)
      ? picked.key
      : allocations
        ? "allocated_cctv"
        : "cctv_count";
  const metricIndex = Math.max(
    metrics.findIndex((item) => item.key === metricKey),
    0
  );
  const metric = metrics[metricIndex];
  const valueOf = (item: DistrictMap, key: MetricKey) =>
    key === "allocated_cctv" ? (allocations?.[item.district] ?? 0) : item[key];
  const selected = data.districts.find((item) => item.district === selectedDistrict);
  const maxValues = Object.fromEntries(
    metrics.map((item) => [item.key, Math.max(...data.districts.map((district) => valueOf(district, item.key)))])
  ) as Record<MetricKey, number>;
  const values = data.districts.map((item) => valueOf(item, metric.key));
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const projection = createProjection(data.districts);
  const shapes = data.districts.map((item) => {
    const points = item.boundary.map(
      ([longitude, latitude]): [number, number] => [
        projection.x(longitude),
        projection.y(latitude),
      ]
    );
    return {
      item,
      points,
      label: centroid(points),
      color: mixColor((valueOf(item, metric.key) - minValue) / (maxValue - minValue || 1)),
    };
  });
  const tableRows = [...data.districts].sort((a, b) => b.cctv_count - a.cctv_count);
  const summaries = [
    ["분석 대상", `${data.district_count}개 구`],
    ["CCTV (2025년)", `${data.total_cctv.toLocaleString("ko-KR")}대`],
    ["5대 범죄 발생 (2021년)", `${data.total_occurrence.toLocaleString("ko-KR")}건`],
    ["인구 (2025년)", `${data.total_population.toLocaleString("ko-KR")}명`],
  ];

  return (
    <section
      aria-labelledby="seoul-map-title"
      className="mt-3 rounded-2xl border bg-muted/40 p-4 sm:p-6"
    >
      <h3 id="seoul-map-title" className="text-xl font-bold">
        서울시 자치구별 CCTV·범죄 지도
      </h3>
      <dl className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        {summaries.map(([label, value]) => (
          <div key={label} className="rounded-lg border bg-background px-3.5 py-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-lg font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="relative mt-3 overflow-hidden rounded-xl border bg-background">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`서울시 자치구별 ${metric.label} 지도`}
          className="block h-auto w-full"
        >
          {LONGITUDES.map((longitude) => (
            <g key={longitude}>
              <line
                x1={projection.x(longitude)}
                x2={projection.x(longitude)}
                y1={0}
                y2={HEIGHT - 24}
                stroke="var(--muted)"
              />
              <text
                x={projection.x(longitude)}
                y={HEIGHT - 8}
                textAnchor="middle"
                fontSize={11}
                fill="var(--muted-foreground)"
              >
                {longitude.toFixed(1)}
              </text>
            </g>
          ))}
          {LATITUDES.map((latitude) => (
            <g key={latitude}>
              <line x1={40} x2={WIDTH} y1={projection.y(latitude)} y2={projection.y(latitude)} stroke="var(--muted)" />
              <text x={8} y={projection.y(latitude) + 4} fontSize={11} fill="var(--muted-foreground)">
                {latitude.toFixed(1)}
              </text>
            </g>
          ))}
          {shapes.map(({ item, points, color }) => (
            <polygon
              key={item.district}
              points={points.map((point) => point.join(",")).join(" ")}
              fill={color}
              stroke="var(--background)"
              strokeWidth={1.5}
              role="button"
              tabIndex={0}
              aria-label={`${item.district} 데이터 보기`}
              aria-pressed={item.district === selectedDistrict}
              className="cursor-pointer outline-none hover:opacity-80 focus-visible:opacity-80"
              onClick={() => setSelectedDistrict(item.district)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setSelectedDistrict(item.district);
                }
              }}
            >
              <title>
                {`${item.district} · ${metric.label} ${formatValue(metric.key, valueOf(item, metric.key))}${metric.unit}`}
              </title>
            </polygon>
          ))}
          {shapes
            .filter(({ item }) => item.district === selectedDistrict)
            .map(({ item, points }) => (
              <polygon
                key={item.district}
                points={points.map((point) => point.join(",")).join(" ")}
                fill="none"
                stroke="var(--foreground)"
                strokeWidth={3}
                pointerEvents="none"
              />
            ))}
          {showNames &&
            shapes.map(({ item, label }) => (
              <text
                key={item.district}
                x={label[0]}
                y={label[1]}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={11}
                fontWeight={600}
                fill="#fff"
                stroke="#14100c"
                strokeWidth={3}
                paintOrder="stroke"
                pointerEvents="none"
              >
                {item.district}
              </text>
            ))}
          {showStations &&
            data.districts.map((item) => (
              <circle
                key={item.station_name}
                cx={projection.x(item.station_longitude)}
                cy={projection.y(item.station_latitude)}
                r={5}
                fill="#3d95d6"
                stroke="#14100c"
                strokeWidth={1.5}
              >
                <title>{item.station_name}</title>
              </circle>
            ))}
        </svg>

        <fieldset className="absolute top-2 right-2 rounded-md border bg-card/95 px-2.5 py-1.5 text-sm shadow">
          <legend className="sr-only">지도에 표시할 지표</legend>
          <label htmlFor="seoul-map-metric" className="block font-bold">
            {metric.label}
          </label>
          <input
            id="seoul-map-metric"
            type="range"
            min={0}
            max={metrics.length - 1}
            step={1}
            value={metricIndex}
            aria-valuetext={metric.label}
            onChange={(event) =>
              setPicked({ key: metrics[Number(event.target.value)].key, resultId })
            }
            className="mt-1 w-48 cursor-pointer accent-primary"
          />
          <div aria-hidden="true" className="flex w-48 justify-between text-[10px] text-muted-foreground">
            {metrics.map((item, index) => (
              <span key={item.key} className={index === metricIndex ? "font-bold text-primary" : ""}>
                {index + 1}
              </span>
            ))}
          </div>
          <hr className="my-1 border-border" />
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={showNames}
              onChange={(event) => setShowNames(event.target.checked)}
            />
            구 이름
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={showStations}
              onChange={(event) => setShowStations(event.target.checked)}
            />
            대표 경찰서 위치
          </label>
        </fieldset>

        <div className="absolute right-2 bottom-2 rounded-md border bg-card/95 px-3 py-2 text-xs shadow">
          <b className="mb-2 block">{metric.label}</b>
          <div className="flex h-24 gap-2">
            <i
              aria-hidden="true"
              className="w-4"
              style={{ background: `linear-gradient(${[...COLORS].reverse().join(",")})` }}
            />
            <span className="flex flex-col justify-between">
              <span>
                높음 {formatValue(metric.key, maxValue)}
                {metric.unit}
              </span>
              <span>
                낮음 {formatValue(metric.key, minValue)}
                {metric.unit}
              </span>
            </span>
          </div>
        </div>
      </div>

      <section aria-live="polite" className="mt-3 rounded-xl border px-3.5 py-3">
        {selected ? (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="text-lg font-bold">{selected.district}</h4>
              <p className="text-xs text-muted-foreground">대표 경찰서 · {selected.station_name}</p>
            </div>
            <ul className="mt-3 space-y-2.5">
              {metrics.map((item, index) => (
                <li key={item.key} className="text-sm">
                  <div className="flex justify-between gap-2">
                    <span className={index === metricIndex ? "font-bold" : "text-muted-foreground"}>
                      {item.label}
                    </span>
                    <span className="font-bold">
                      {formatValue(item.key, valueOf(selected, item.key))}
                      {item.unit}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${selected.district} ${item.label}`}
                    aria-valuemin={0}
                    aria-valuemax={maxValues[item.key]}
                    aria-valuenow={valueOf(selected, item.key)}
                    className="mt-1 h-2 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-500"
                      style={{ width: `${(valueOf(selected, item.key) / maxValues[item.key]) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">막대 길이는 25개 구 중 가장 큰 값을 100%로 본 비율입니다.</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">지도에서 구를 누르면 해당 구의 데이터를 볼 수 있습니다.</p>
        )}
      </section>

      <details className="mt-3 rounded-xl border px-3.5 py-3">
        <summary className="cursor-pointer font-bold">자치구별 수치 표</summary>
        <div className="overflow-x-auto">
          <table className="mt-2.5 w-full border-collapse text-sm whitespace-nowrap">
            <thead>
              <tr>
                <th className="border-b border-border px-2 py-1.5 text-left">자치구</th>
                {metrics.map((item) => (
                  <th key={item.key} className="border-b border-border px-2 py-1.5 text-right">
                    {item.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((item) => (
                <tr key={item.district}>
                  <th className="border-b border-border px-2 py-1.5 text-left">{item.district}</th>
                  {metrics.map((metricItem) => (
                    <td key={metricItem.key} className="border-b border-border px-2 py-1.5 text-right">
                      {formatValue(metricItem.key, valueOf(item, metricItem.key))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        CCTV와 인구는 2025년, 범죄는 2021년 자료라 연도가 다릅니다. 인구 1만 명당 범죄는 2021년
        범죄를 2021년 인구로 나눈 값이고, 나머지는 구별 총 수치입니다.
      </p>
    </section>
  );
}
