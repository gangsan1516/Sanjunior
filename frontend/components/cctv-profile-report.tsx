"use client";

import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchJson } from "@/lib/api";

// 백엔드 CctvPopulationModel(Pydantic) 응답 구조와 동일합니다.
type DistrictCctv = {
  district: string;
  cctv_count: number;
  population: number;
  cctv_per_10k: number;
};

export function CctvProfileReport() {
  const [districts, setDistricts] = useState<DistrictCctv[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJson<DistrictCctv[]>("/cctv")
      .then(setDistricts)
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : "CCTV 데이터를 불러오지 못했습니다."
        )
      );
  }, []);

  return (
    <section
      aria-labelledby="cctv-title"
      className="mx-auto mt-6 w-full max-w-[1180px] space-y-4 rounded-2xl border bg-card p-4 text-card-foreground sm:p-5"
    >
      <header>
        <h1
          id="cctv-title"
          className="text-lg font-semibold leading-tight sm:text-xl"
        >
          구별 CCTV 개수와 인구수
        </h1>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          2025년 범죄예방 수사용 CCTV(대)와 인구수(명)이며 서울시 합계는
          제외했습니다.
        </p>
      </header>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {!error && !districts && (
        <p role="status" className="text-sm text-muted-foreground">
          CCTV 데이터를 불러오는 중입니다.
        </p>
      )}
      {districts && (
        <Table aria-labelledby="cctv-title">
          <TableHeader className="bg-muted">
            <TableRow className="hover:bg-transparent">
              <TableHead className="font-bold">자치구</TableHead>
              <TableHead className="text-right font-bold">CCTV 개수</TableHead>
              <TableHead className="text-right font-bold">인구수</TableHead>
              <TableHead className="text-right font-bold">
                인구 1만 명당 CCTV
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {districts.map((item) => (
              <TableRow key={item.district}>
                <TableCell>{item.district}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {item.cctv_count.toLocaleString("ko-KR")}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {item.population.toLocaleString("ko-KR")}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {item.cctv_per_10k.toFixed(1)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
