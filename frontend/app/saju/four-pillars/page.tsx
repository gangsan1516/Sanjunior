import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SajuAdminLink } from "@/components/saju-admin-link";
import { SajuDashboard } from "@/components/saju-dashboard";
import { SAJU_PATH } from "@/lib/routes";

export const metadata: Metadata = {
  title: "사주팔자 · sanjunior",
};

export default function SajuFourPillarsPage() {
  return (
    <div className="mx-auto mt-6 w-full max-w-[720px]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <Link
          href={SAJU_PATH}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          나의 결 탐색
        </Link>
        <SajuAdminLink />
      </div>
      <SajuDashboard />
    </div>
  );
}
