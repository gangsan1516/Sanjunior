"use client";

import { useEffect, useState } from "react";
import { fetchJson } from "@/lib/api";

// 백엔드 correlation_model.py(Pydantic) 응답 구조와 동일합니다.
type HistogramBin = { start: number; end: number; count: number };

type CorrelationVariable = {
  key: string;
  label: string;
  values: number[];
  bins: HistogramBin[];
};

type BandPoint = { x: number; lower: number; upper: number };

type CorrelationPair = {
  x_key: string;
  y_key: string;
  r: number;
  slope: number;
  intercept: number;
  band: BandPoint[];
};

type CorrelationGroup = {
  key: string;
  title: string;
  description: string;
  districts: string[];
  variables: CorrelationVariable[];
  pairs: CorrelationPair[];
};

type SeoulCorrelationResponse = { groups: CorrelationGroup[] };

const CELL_WIDTH = 200;
const CELL_HEIGHT = 190;
const MARGIN = { left: 48, right: 10, top: 10, bottom: 38 };
const PLOT_WIDTH = CELL_WIDTH - MARGIN.left - MARGIN.right;
const PLOT_HEIGHT = CELL_HEIGHT - MARGIN.top - MARGIN.bottom;
const POINT_COLOR = "#c98a1f";
const BAND_COLOR = "#c98a1f";

type Domain = [number, number];

// 축 범위를 5% 여유를 두고 잡습니다.
function paddedDomain(values: number[]): Domain {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = (max - min || 1) * 0.05;
  return [min - pad, max + pad];
}

// 눈금 간격을 1·2·2.5·5 단위 중 4~6개가 되도록 고릅니다.
function ticks([min, max]: Domain): number[] {
  const raw = (max - min) / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((unit) => unit * power).find((value) => value >= raw) ?? raw;
  const result: number[] = [];
  for (let value = Math.ceil(min / step) * step; value <= max + 1e-9; value += step) {
    result.push(Number(value.toFixed(4)));
  }
  return result;
}

function scale([min, max]: Domain, from: number, to: number) {
  return (value: number) => from + ((value - min) / (max - min)) * (to - from);
}

function formatTick(value: number) {
  return Number.isInteger(value) ? value.toString() : value.toFixed(2).replace(/0$/, "");
}

function Axes({
  xDomain,
  yDomain,
  xLabel,
  yLabel,
}: {
  xDomain: Domain;
  yDomain: Domain;
  xLabel: string;
  yLabel: string;
}) {
  const x = scale(xDomain, 0, PLOT_WIDTH);
  const y = scale(yDomain, PLOT_HEIGHT, 0);
  return (
    <g fontSize={10} fill="var(--muted-foreground)">
      <rect width={PLOT_WIDTH} height={PLOT_HEIGHT} fill="none" stroke="var(--muted-foreground)" />
      {ticks(xDomain).map((tick) => (
        <g key={`x${tick}`} transform={`translate(${x(tick)},${PLOT_HEIGHT})`}>
          <line y2={4} stroke="var(--muted-foreground)" />
          <text y={15} textAnchor="middle">
            {formatTick(tick)}
          </text>
        </g>
      ))}
      {ticks(yDomain).map((tick) => (
        <g key={`y${tick}`} transform={`translate(0,${y(tick)})`}>
          <line x2={-4} stroke="var(--muted-foreground)" />
          <text x={-7} dy="0.32em" textAnchor="end">
            {formatTick(tick)}
          </text>
        </g>
      ))}
      <text x={PLOT_WIDTH / 2} y={PLOT_HEIGHT + 31} textAnchor="middle" fontSize={11}>
        {xLabel}
      </text>
      <text
        transform={`translate(${-38},${PLOT_HEIGHT / 2}) rotate(-90)`}
        textAnchor="middle"
        fontSize={11}
      >
        {yLabel}
      </text>
    </g>
  );
}

function HistogramCell({ variable }: { variable: CorrelationVariable }) {
  const xDomain: Domain = [variable.bins[0].start, variable.bins[variable.bins.length - 1].end];
  const maxCount = Math.max(...variable.bins.map((bin) => bin.count));
  const yDomain: Domain = [0, maxCount * 1.05];
  const x = scale(xDomain, 0, PLOT_WIDTH);
  const y = scale(yDomain, PLOT_HEIGHT, 0);
  return (
    <>
      {variable.bins.map((bin) => (
        <rect
          key={bin.start}
          x={x(bin.start)}
          y={y(bin.count)}
          width={Math.max(x(bin.end) - x(bin.start) - 1, 0)}
          height={PLOT_HEIGHT - y(bin.count)}
          fill={POINT_COLOR}
          fillOpacity={0.8}
        >
          <title>{`${bin.start.toFixed(2)}~${bin.end.toFixed(2)}: ${bin.count}개 구`}</title>
        </rect>
      ))}
      <Axes xDomain={xDomain} yDomain={yDomain} xLabel={variable.label} yLabel="자치구 수" />
    </>
  );
}

function ScatterCell({
  clipId,
  districts,
  xVariable,
  yVariable,
  pair,
}: {
  clipId: string;
  districts: string[];
  xVariable: CorrelationVariable;
  yVariable: CorrelationVariable;
  pair: CorrelationPair;
}) {
  const xDomain = paddedDomain(xVariable.values);
  const yDomain = paddedDomain([
    ...yVariable.values,
    ...pair.band.flatMap((point) => [point.lower, point.upper]),
  ]);
  const x = scale(xDomain, 0, PLOT_WIDTH);
  const y = scale(yDomain, PLOT_HEIGHT, 0);
  const band = [
    ...pair.band.map((point) => `${x(point.x)},${y(point.upper)}`),
    ...[...pair.band].reverse().map((point) => `${x(point.x)},${y(point.lower)}`),
  ].join(" ");
  const first = pair.band[0];
  const last = pair.band[pair.band.length - 1];

  return (
    <>
      <clipPath id={clipId}>
        <rect width={PLOT_WIDTH} height={PLOT_HEIGHT} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <polygon points={band} fill={BAND_COLOR} fillOpacity={0.15} />
        <line
          x1={x(first.x)}
          y1={y(pair.slope * first.x + pair.intercept)}
          x2={x(last.x)}
          y2={y(pair.slope * last.x + pair.intercept)}
          stroke={POINT_COLOR}
          strokeWidth={1.5}
        />
        {districts.map((district, index) => (
          <circle
            key={district}
            cx={x(xVariable.values[index])}
            cy={y(yVariable.values[index])}
            r={3}
            fill={POINT_COLOR}
          >
            <title>
              {`${district} · ${xVariable.label} ${xVariable.values[index].toFixed(2)} · ${yVariable.label} ${yVariable.values[index].toFixed(2)}`}
            </title>
          </circle>
        ))}
      </g>
      <text x={8} y={16} fontSize={11} fill="var(--foreground)">
        r = {pair.r >= 0 ? "+" : ""}
        {pair.r.toFixed(2)}
      </text>
      <Axes xDomain={xDomain} yDomain={yDomain} xLabel={xVariable.label} yLabel={yVariable.label} />
    </>
  );
}

function PairPlot({ group }: { group: CorrelationGroup }) {
  const size = group.variables.length;
  const findPair = (xKey: string, yKey: string) =>
    group.pairs.find((pair) => pair.x_key === xKey && pair.y_key === yKey);

  return (
    <svg
      viewBox={`0 0 ${CELL_WIDTH * size} ${CELL_HEIGHT * size}`}
      role="img"
      aria-label={`${group.title} 산점도 행렬`}
      className="mx-auto w-full max-w-[600px]"
    >
      {group.variables.map((rowVariable, row) =>
        group.variables.map((columnVariable, column) => {
          const pair = findPair(columnVariable.key, rowVariable.key);
          return (
            <g
              key={`${row}-${column}`}
              transform={`translate(${column * CELL_WIDTH + MARGIN.left},${row * CELL_HEIGHT + MARGIN.top})`}
            >
              {row === column ? (
                <HistogramCell variable={rowVariable} />
              ) : pair ? (
                <ScatterCell
                  clipId={`${group.key}-${row}-${column}`}
                  districts={group.districts}
                  xVariable={columnVariable}
                  yVariable={rowVariable}
                  pair={pair}
                />
              ) : null}
            </g>
          );
        })
      )}
    </svg>
  );
}

export function SeoulCorrelation() {
  const [data, setData] = useState<SeoulCorrelationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [groupKey, setGroupKey] = useState<string | null>(null);

  useEffect(() => {
    fetchJson<SeoulCorrelationResponse>("/seoul-correlation")
      .then(setData)
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : "범죄 상관관계를 불러오지 못했습니다."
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
        범죄 상관관계를 불러오는 중입니다.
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
                ? "rounded-lg bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground"
                : "rounded-lg border bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted"
            }
          >
            {item.title}
          </button>
        ))}
      </div>
      <div className="mt-3 rounded-2xl border bg-muted/40 p-4">
        <p className="text-sm">{group.description}</p>
        <div className="mt-3 rounded-xl border bg-background p-3">
          <PairPlot group={group} />
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          점에 마우스를 올리면 자치구 이름과 지수를 볼 수 있습니다.
        </p>
      </div>
    </div>
  );
}
