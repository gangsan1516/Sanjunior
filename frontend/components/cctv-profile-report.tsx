"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchJson } from "@/lib/api";

// 백엔드 CctvProfile(Pydantic) 응답 구조와 동일합니다.
type CctvProfile = {
  file_name: string;
  title: string;
  notes: string[];
  row_count: number;
  column_count: number;
  missing_count: number;
  duplicate_district_count: number;
  first_period: string;
  latest_period: string;
  columns: {
    period: string;
    missing_count: number;
    min: number;
    median: number;
    mean: number;
    max: number;
    std: number;
    computed_total: number;
    reported_total: number | null;
    is_total_matched: boolean;
  }[];
  decreases: {
    district: string;
    previous_period: string;
    period: string;
    previous_count: number;
    count: number;
  }[];
  districts: {
    district: string;
    first_count: number | null;
    latest_count: number | null;
    growth_rate: number | null;
  }[];
};

function formatNumber(value: number | null) {
  return value === null ? "결측" : value.toLocaleString("ko-KR");
}

// 첫 열은 이름, 나머지 열은 숫자이므로 오른쪽으로 정렬합니다.
function ProfileTable({
  title,
  description,
  headers,
  rows,
}: {
  title: string;
  description: string;
  headers: string[];
  rows: { key: string; cells: ReactNode[] }[];
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="text-xs text-muted-foreground sm:text-sm">{description}</p>
      <Table aria-label={title}>
        <TableHeader className="bg-muted">
          <TableRow className="hover:bg-transparent">
            {headers.map((header, index) => (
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
          {rows.map((row) => (
            <TableRow key={row.key}>
              {row.cells.map((cell, index) => (
                <TableCell
                  key={headers[index]}
                  className={index > 0 ? "text-right tabular-nums" : ""}
                >
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}

export function CctvProfileReport() {
  const [profile, setProfile] = useState<CctvProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJson<CctvProfile>("/cctv/profile")
      .then(setProfile)
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : "프로파일링 결과를 불러오지 못했습니다."
        )
      );
  }, []);

  return (
    <div className="mx-auto mt-6 w-full max-w-[1180px] space-y-8 rounded-2xl border bg-card p-4 text-card-foreground sm:p-5">
      <header>
        <h1 className="text-lg font-semibold leading-tight sm:text-xl">
          CCTV 데이터 프로파일링
        </h1>
        {profile && (
          <p className="mt-1 break-words text-xs text-muted-foreground sm:text-sm">
            {profile.file_name}
          </p>
        )}
      </header>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {!error && !profile && (
        <p role="status" className="text-sm text-muted-foreground">
          프로파일링 결과를 불러오는 중입니다.
        </p>
      )}
      {profile && (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "자치구(행)", value: profile.row_count },
              { label: "컬럼", value: profile.column_count },
              { label: "결측치", value: profile.missing_count },
              { label: "중복 자치구", value: profile.duplicate_district_count },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border p-3">
                <dt className="text-xs text-muted-foreground">{item.label}</dt>
                <dd className="mt-1 text-xl font-semibold">
                  {formatNumber(item.value)}
                </dd>
              </div>
            ))}
          </dl>

          <ProfileTable
            title="기간별 통계"
            description="자치구별 누적 설치 수량(대)의 통계입니다. 합계 확인은 자치구 값을 더한 결과와 원본의 합계를 비교한 것입니다."
            headers={["기간", "결측", "최소", "중앙값", "평균", "최대", "표준편차", "합계", "합계 확인"]}
            rows={profile.columns.map((column) => ({
              key: column.period,
              cells: [
                column.period,
                formatNumber(column.missing_count),
                formatNumber(column.min),
                formatNumber(column.median),
                formatNumber(column.mean),
                formatNumber(column.max),
                formatNumber(column.std),
                formatNumber(column.computed_total),
                column.is_total_matched
                  ? "일치"
                  : `불일치 (원본 ${formatNumber(column.reported_total)})`,
              ],
            }))}
          />

          <ProfileTable
            title={`확인이 필요한 값 · ${profile.decreases.length}건`}
            description="누적 수량인데 직전 기간보다 줄어든 구간입니다. 줄어든 이유는 파일에 나와 있지 않습니다."
            headers={["자치구", "구간", "이전", "이후", "차이"]}
            rows={profile.decreases.map((item) => ({
              key: `${item.district}-${item.period}`,
              cells: [
                item.district,
                `${item.previous_period} → ${item.period}`,
                formatNumber(item.previous_count),
                formatNumber(item.count),
                formatNumber(item.count - item.previous_count),
              ],
            }))}
          />

          <ProfileTable
            title="자치구별 설치 수량"
            description={`${profile.latest_period} 설치 수량이 많은 순서입니다. 증가율은 ${profile.first_period}과 비교한 값입니다.`}
            headers={["자치구", profile.first_period, profile.latest_period, "증가율"]}
            rows={profile.districts.map((item) => ({
              key: item.district,
              cells: [
                item.district,
                formatNumber(item.first_count),
                formatNumber(item.latest_count),
                item.growth_rate === null
                  ? "-"
                  : `${formatNumber(item.growth_rate)}%`,
              ],
            }))}
          />

          <ul className="space-y-1 text-xs text-muted-foreground">
            {profile.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
