import type { Metadata } from "next";
import { TitanicFeatureEngineering } from "@/components/titanic-feature-engineering";
import { TitanicHero } from "@/components/titanic-hero";
import { TitanicSurvivalDashboard } from "@/components/titanic-survival-dashboard";

export const metadata: Metadata = {
  title: "타이타닉 · sanjunior",
};

export default function TitanicPage() {
  return (
    <div className="mx-auto mt-6 grid w-full max-w-[1180px] items-stretch gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <TitanicHero />
      <TitanicSurvivalDashboard />
      <TitanicFeatureEngineering />
    </div>
  );
}
