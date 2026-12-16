import type { Metadata } from "next";
import { TitanicPassengerTable } from "@/components/titanic-passenger-table";

export const metadata: Metadata = {
  title: "테스트 데이터 · sanjunior",
};

export default function TitanicTestPage() {
  return (
    <TitanicPassengerTable
      title="테스트 데이터 목록"
      source="test.csv"
      endpoint="/titanic/test"
      hasSurvived={false}
    />
  );
}
