import type { Metadata } from "next";
import { SajuExplorations, SajuIdentity } from "@/components/saju-landing";

export const metadata: Metadata = {
  title: "사주풀이 · sanjunior",
};

export default function SajuPage() {
  return (
    <div className="mx-auto mt-6 w-full max-w-[1000px]">
      <SajuIdentity />
      <SajuExplorations />
    </div>
  );
}
