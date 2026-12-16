import type { Metadata } from "next";
import { TitanicHero } from "@/components/titanic-hero";
import { TitanicSurvivalDashboard } from "@/components/titanic-survival-dashboard";

export const metadata: Metadata = {
  title: "타이타닉 · sanjunior",
};

export default function TitanicPage() {
  return (
    <div className="mx-auto mt-6 grid w-full max-w-[1180px] grid-cols-[minmax(0,1fr)] gap-5">
      <TitanicHero />
      <TitanicSurvivalDashboard />
    </div>
  );
}
