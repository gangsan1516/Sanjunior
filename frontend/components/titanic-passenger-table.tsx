"use client";

import { useEffect, useState } from "react";
import { MoveHorizontal } from "lucide-react";
import { TitanicTableOfContents } from "@/components/titanic-table-of-contents";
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

// 백엔드 Passenger(Pydantic) 응답 구조와 동일합니다.
type TitanicPassenger = {
  passenger_id: number;
  survived: number | null;
  pclass: number;
  name: string;
  gender: string;
  age: number | null;
  sib_sp: number;
  parch: number;
  ticket: string;
  fare: number | null;
  cabin: string | null;
  embarked: string | null;
};

// label의 괄호는 원본 CSV 컬럼명입니다.
const PASSENGER_COLUMNS: readonly {
  key: keyof TitanicPassenger;
  label: string;
}[] = [
  { key: "passenger_id", label: "승객 번호(PassengerId)" },
  { key: "survived", label: "생존 여부(Survived)" },
  { key: "pclass", label: "객실 등급(Pclass)" },
  { key: "name", label: "이름(Name)" },
  { key: "gender", label: "성별(Sex)" },
  { key: "age", label: "나이(Age)" },
  { key: "sib_sp", label: "형제자매·배우자 수(SibSp)" },
  { key: "parch", label: "부모·자녀 수(Parch)" },
  { key: "ticket", label: "티켓 번호(Ticket)" },
  { key: "fare", label: "운임(Fare)" },
  { key: "cabin", label: "객실 번호(Cabin)" },
  { key: "embarked", label: "탑승 항구(Embarked)" },
];

const PAGE_SIZE = 20;

type TitanicPassengerTableProps = {
  title: string;
  source: string;
  endpoint: string;
  // test.csv처럼 Survived 컬럼이 없는 데이터는 false로 둡니다.
  hasSurvived: boolean;
};

export function TitanicPassengerTable({
  title,
  source,
  endpoint,
  hasSurvived,
}: TitanicPassengerTableProps) {
  const [passengers, setPassengers] = useState<TitanicPassenger[] | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJson<TitanicPassenger[]>(endpoint)
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error("승객 목록을 불러오지 못했습니다.");
        }
        setPassengers(data);
      })
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : "승객 목록을 불러오지 못했습니다."
        )
      );
  }, [endpoint]);

  const columns = hasSurvived
    ? PASSENGER_COLUMNS
    : PASSENGER_COLUMNS.filter((column) => column.key !== "survived");
  const pageCount = Math.max(
    1,
    Math.ceil((passengers?.length ?? 0) / PAGE_SIZE)
  );

  return (
    <div className="mx-auto mt-6 w-full max-w-[1180px] space-y-5">
      <TitanicTableOfContents activeSection="exploration" />
      <section
        aria-labelledby="titanic-passenger-table-title"
        className="rounded-2xl border bg-card p-4 text-card-foreground sm:p-5"
      >
        <header className="pb-4">
          <h1
            id="titanic-passenger-table-title"
            className="text-lg font-semibold leading-tight sm:text-xl"
          >
            {title}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {source}
          </p>
        </header>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {!error && !passengers && (
          <p role="status" className="text-sm text-muted-foreground">
            승객 목록을 불러오는 중입니다.
          </p>
        )}
        {passengers && (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p aria-live="polite" className="text-sm">
                {passengers.length}명 · {page} / {pageCount} 페이지
              </p>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <MoveHorizontal aria-hidden="true" className="size-4" />
                좌우로 스크롤해 모든 열을 확인하세요.
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={page <= 1}
                  onClick={() => setPage((previous) => previous - 1)}
                >
                  이전
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={page >= pageCount}
                  onClick={() => setPage((previous) => previous + 1)}
                >
                  다음
                </Button>
              </div>
            </div>
            <Table>
              <TableHeader className="bg-muted">
                <TableRow className="hover:bg-transparent">
                  {columns.map((column) => (
                    <TableHead key={column.key} className="pr-6 font-bold">
                      {column.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {passengers
                  .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                  .map((passenger) => (
                  <TableRow key={passenger.passenger_id}>
                    {columns.map((column) => (
                      <TableCell
                        key={column.key}
                        className={`py-2.5 ${
                          column.key === "name"
                            ? "min-w-48 whitespace-normal"
                            : ""
                        }`}
                      >
                        {passenger[column.key] ?? (
                          <span className="text-muted-foreground">결측</span>
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </section>
    </div>
  );
}
