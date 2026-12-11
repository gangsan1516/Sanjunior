import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// key는 CSV 컬럼을 snake_case로 옮긴 이름으로, 백엔드 passenger 모델 속성과 동일합니다.
const PASSENGER_COLUMNS = [
  { key: "passenger_id", label: "승객 번호" },
  { key: "survived", label: "생존 여부" },
  { key: "pclass", label: "객실 등급" },
  { key: "name", label: "이름" },
  { key: "gender", label: "성별" },
  { key: "age", label: "나이" },
  { key: "sib_sp", label: "동반 형제·배우자 수" },
  { key: "parch", label: "동반 부모·자녀 수" },
  { key: "ticket", label: "티켓 번호" },
  { key: "fare", label: "운임" },
  { key: "cabin", label: "객실 번호" },
  { key: "embarked", label: "탑승 항구" },
] as const;

type TitanicPassengerTableProps = {
  title: string;
  source: string;
  // test.csv처럼 Survived 컬럼이 없는 데이터는 false로 둡니다.
  hasSurvived: boolean;
};

export function TitanicPassengerTable({
  title,
  source,
  hasSurvived,
}: TitanicPassengerTableProps) {
  const columns = hasSurvived
    ? PASSENGER_COLUMNS
    : PASSENGER_COLUMNS.filter((column) => column.key !== "survived");

  return (
    <section
      aria-labelledby="titanic-passenger-table-title"
      className="mx-auto mt-6 w-full max-w-[1180px] rounded-2xl border border-white/15 bg-[#101010] p-4 text-white shadow-xl sm:p-5"
    >
      <header className="border-b border-white/15 pb-4">
        <h1
          id="titanic-passenger-table-title"
          className="text-lg font-semibold leading-tight sm:text-xl"
        >
          {title}
        </h1>
        <p className="mt-1 text-xs text-slate-300 sm:text-sm">{source}</p>
      </header>

      <Table className="mt-4">
        <TableHeader>
          <TableRow className="border-white/15 hover:bg-transparent">
            {columns.map((column) => (
              <TableHead key={column.key} className="text-slate-200">
                {column.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody />
      </Table>
    </section>
  );
}
