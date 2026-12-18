"use client";

import { useEffect, useState } from "react";
import { fetchJson } from "@/lib/api";

// 백엔드 heatmap_model.py(Pydantic) 응답 구조와 동일합니다.
type HeatmapRow = { district: string; values: (number | null)[] };

type HeatmapGroup = {
  key: string;
  title: string;
  description: string;
  legend_label: string;
  color_max: number;
  crime_types: string[];
  rows: HeatmapRow[];
};

type SeoulHeatmapResponse = { groups: HeatmapGroup[] };

// 어두운 자주색에서 밝은 살구색으로 가는 색 단계입니다(seaborn rocket과 비슷한 톤).
const COLORS = ["#03051a", "#4c1d4b", "#a11a5b", "#e83f3f", "#f69c73", "#faebdd"];
const LABEL_WIDTH = 70;
const CELL_WIDTH = 72;
const CELL_HEIGHT = 22;
const TOP = 8;
const AXIS_HEIGHT = 30;
const LEGEND_GAP = 26;
const LEGEND_WIDTH = 14;
const LEGEND_TICKS = [0, 0.2, 0.4, 0.6, 0.8, 1];

function colorAt(ratio: number) {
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

function Heatmap({ group }: { group: HeatmapGroup }) {
  const plotWidth = CELL_WIDTH * group.crime_types.length;
  const plotHeight = CELL_HEIGHT * group.rows.length;
  const legendX = LABEL_WIDTH + plotWidth + LEGEND_GAP;
  const legendTop = TOP + plotHeight * 0.12;
  const legendHeight = plotHeight * 0.76;
  const width = legendX + LEGEND_WIDTH + 70;
  const height = TOP + plotHeight + AXIS_HEIGHT;
  const gradientId = `heatmap-gradient-${group.key}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`${group.title} 히트맵`}
      className="mx-auto w-full max-w-[560px]"
      fontSize={10}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="1" x2="0" y2="0">
          {COLORS.map((color, index) => (
            <stop key={color} offset={index / (COLORS.length - 1)} stopColor={color} />
          ))}
        </linearGradient>
      </defs>

      {group.rows.map((row, rowIndex) => {
        const y = TOP + rowIndex * CELL_HEIGHT;
        return (
          <g key={row.district}>
            <text x={LABEL_WIDTH - 8} y={y + CELL_HEIGHT / 2} dy="0.32em" textAnchor="end" fill="#222">
              {row.district}
            </text>
            {row.values.map((value, column) => {
              const ratio = value === null ? 0 : value / group.color_max;
              const x = LABEL_WIDTH + column * CELL_WIDTH;
              return (
                <g key={group.crime_types[column]}>
                  <rect
                    x={x}
                    y={y}
                    width={CELL_WIDTH}
                    height={CELL_HEIGHT}
                    fill={value === null ? "#e5e5e5" : colorAt(ratio)}
                    stroke="#fff"
                    strokeWidth={1.5}
                  >
                    <title>
                      {`${row.district} · ${group.crime_types[column]} · ${value === null ? "계산 불가" : value.toFixed(1)}`}
                    </title>
                  </rect>
                  <text
                    x={x + CELL_WIDTH / 2}
                    y={y + CELL_HEIGHT / 2}
                    dy="0.32em"
                    textAnchor="middle"
                    fill={value !== null && ratio < 0.75 ? "#fff" : "#222"}
                    pointerEvents="none"
                  >
                    {value === null ? "-" : value.toFixed(1)}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}

      {group.crime_types.map((crimeType, column) => {
        const x = LABEL_WIDTH + column * CELL_WIDTH + CELL_WIDTH / 2;
        return (
          <g key={crimeType} transform={`translate(${x},${TOP + plotHeight})`}>
            <line y2={4} stroke="#222" />
            <text y={16} textAnchor="middle" fill="#222">
              {crimeType}
            </text>
          </g>
        );
      })}

      <rect x={legendX} y={legendTop} width={LEGEND_WIDTH} height={legendHeight} fill={`url(#${gradientId})`} />
      {LEGEND_TICKS.map((tick) => {
        const y = legendTop + legendHeight * (1 - tick);
        return (
          <g key={tick} transform={`translate(${legendX + LEGEND_WIDTH},${y})`}>
            <line x2={4} stroke="#222" />
            <text x={7} dy="0.32em" fill="#222">
              {Math.round(tick * group.color_max)}
            </text>
          </g>
        );
      })}
      <text
        transform={`translate(${legendX + LEGEND_WIDTH + 48},${legendTop + legendHeight / 2}) rotate(-90)`}
        textAnchor="middle"
        fill="#222"
        fontSize={11}
      >
        {group.legend_label}
      </text>
    </svg>
  );
}

export function SeoulHeatmap() {
  const [data, setData] = useState<SeoulHeatmapResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [groupKey, setGroupKey] = useState<string | null>(null);

  useEffect(() => {
    fetchJson<SeoulHeatmapResponse>("/seoul-heatmap")
      .then(setData)
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : "범죄 유형별 히트맵을 불러오지 못했습니다."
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
        범죄 유형별 히트맵을 불러오는 중입니다.
      </p>
    );
  }

  const group = data.groups.find((item) => item.key === groupKey) ?? data.groups[0];

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        {data.groups.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={item.key === group.key}
            onClick={() => setGroupKey(item.key)}
            className={
              item.key === group.key
                ? "rounded-lg bg-[#1d6b5c] px-3 py-1.5 text-sm font-bold text-white"
                : "rounded-lg border bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted"
            }
          >
            {item.title}
          </button>
        ))}
      </div>
      <div className="mt-3 rounded-2xl border bg-muted/40 p-4">
        <p className="text-sm">{group.description}</p>
        <div className="mt-3 rounded-xl bg-white p-3">
          <Heatmap group={group} />
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          칸에 마우스를 올리면 자치구와 범죄 유형, 수치를 볼 수 있습니다.
        </p>
      </div>
    </div>
  );
}
