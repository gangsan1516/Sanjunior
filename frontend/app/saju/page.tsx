import type { Metadata } from "next";
import { SajuDashboard } from "@/components/saju-dashboard";

export const metadata: Metadata = {
  title: "사주풀이 · sanjunior",
};

export default function SajuPage() {
  return (
    <div className="mx-auto mt-6 w-full max-w-[720px]">
      <SajuDashboard />
    </div>
  );
}
