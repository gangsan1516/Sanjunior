import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SajuDashboard } from "@/components/saju-dashboard";
import { SAJU_PATH } from "@/lib/routes";

export const metadata: Metadata = {
  title: "사주팔자 · sanjunior",
};

export default function SajuFourPillarsPage() {
  return (
    <div className="mx-auto mt-6 w-full max-w-[720px]">
      <Link
        href={SAJU_PATH}
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        나의 결 탐색
      </Link>
      <SajuDashboard />
    </div>
  );
}
