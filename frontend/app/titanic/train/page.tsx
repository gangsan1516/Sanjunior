import type { Metadata } from "next";
import { TitanicPassengerTable } from "@/components/titanic-passenger-table";

export const metadata: Metadata = {
  title: "학습 데이터 · sanjunior",
};

export default function TitanicTrainPage() {
  return (
    <TitanicPassengerTable
      title="학습 데이터 목록"
      source="train.csv"
      endpoint="/titanic/train"
      hasSurvived
    />
  );
}
