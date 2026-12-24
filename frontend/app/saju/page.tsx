import type { Metadata } from "next";
import { CorridorLink } from "@/components/corridor-link";
import { SajuAdminLink } from "@/components/saju-admin-link";
import { SajuExplorations, SajuIdentity } from "@/components/saju-landing";

export const metadata: Metadata = {
  title: "사주풀이 · sanjunior",
};

export default function SajuPage() {
  return (
    <div className="mx-auto mt-6 w-full max-w-[1000px]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <CorridorLink />
        <SajuAdminLink />
      </div>
      <SajuIdentity />
      <SajuExplorations />
    </div>
  );
}
