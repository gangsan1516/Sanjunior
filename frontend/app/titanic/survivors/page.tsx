import type { Metadata } from "next";
import { TitanicPassengerTable } from "@/components/titanic-passenger-table";

export const metadata: Metadata = {
  title: "학습 데이터 생존자 · sanjunior",
};

export default function TitanicSurvivorsPage() {
  return (
    <TitanicPassengerTable
      title="학습 데이터 생존자 목록"
      source="train.csv · 생존자"
      endpoint="/titanic/survivors"
      hasSurvived
    />
  );
}
