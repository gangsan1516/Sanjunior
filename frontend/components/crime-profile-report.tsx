"use client";

import { useEffect, useState } from "react";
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
import { fetchJson } from "@/lib/api";

// 백엔드 CrimeModel(Pydantic) 응답 구조와 동일합니다.
type DistrictCrime = {
  year: number;
  district: string;
  occurrence_count: number;
  arrest_count: number;
  population: number;
  occurrence_rate: number;
  arrest_rate: number;
  missing_count: number;
};

const HEADERS = ["자치구", "발생", "검거", "인구", "발생율", "검거율"];

function formatRate(value: number) {
  return value.toLocaleString("ko-KR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function CrimeProfileReport() {
  const [profiles, setProfiles] = useState<DistrictCrime[] | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJson<DistrictCrime[]>("/crime")
      .then(setProfiles)
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : "범죄 데이터를 불러오지 못했습니다."
        )
      );
  }, []);

  const years = [...new Set(profiles?.map((item) => item.year))].sort(
    (a, b) => b - a
  );
  // 연도를 고르기 전에는 최신 연도를 보여 줍니다.
  const year = selectedYear ?? years[0];
  const rows = profiles?.filter((item) => item.year === year) ?? [];
  const missingRows = rows.filter((item) => item.missing_count > 0);

  return (
    <section
      aria-labelledby="crime-title"
      className="mx-auto mt-6 w-full max-w-[1180px] space-y-4 rounded-2xl border bg-card p-4 text-card-foreground sm:p-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="crime-title"
            className="text-lg font-semibold leading-tight sm:text-xl"
          >
            구별 5대 범죄 발생율·검거율
          </h2>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            강간·강제추행, 강도, 살인, 절도, 폭력을 합친 값입니다. 발생율은 인구
            10만 명당 발생 건수, 검거율은 발생 대비 검거 비율(%)입니다.
          </p>
        </div>
        {profiles && (
          <Select
            value={String(year)}
            onValueChange={(value) => setSelectedYear(Number(value))}
          >
            <SelectTrigger aria-label="연도 선택">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((item) => (
                <SelectItem key={item} value={String(item)}>
                  {item}년
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </header>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {!error && !profiles && (
        <p role="status" className="text-sm text-muted-foreground">
          범죄 데이터를 불러오는 중입니다.
        </p>
      )}
      {profiles && (
        <>
          <Table aria-labelledby="crime-title">
            <TableHeader className="bg-muted">
              <TableRow className="hover:bg-transparent">
                {HEADERS.map((header, index) => (
                  <TableHead
                    key={header}
                    className={`font-bold ${index > 0 ? "text-right" : ""}`}
                  >
                    {header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((item) => (
                <TableRow key={item.district}>
                  <TableCell>{item.district}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item.occurrence_count.toLocaleString("ko-KR")}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item.arrest_count.toLocaleString("ko-KR")}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item.population.toLocaleString("ko-KR")}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatRate(item.occurrence_rate)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatRate(item.arrest_rate)}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ul className="space-y-1 text-xs text-muted-foreground">
            <li>
              ※ 검거 건수가 발생 건수보다 많으면 검거율이 100%를 넘습니다.
            </li>
            {missingRows.map((item) => (
              <li key={item.district}>
                ※ {item.district}는 원본의 빈 값 {item.missing_count}개를 합계에서
                제외했습니다.
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
