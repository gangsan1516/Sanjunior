import type { Metadata } from "next";
import { SajuAdminLink } from "@/components/saju-admin-link";
import { SajuExplorations, SajuIdentity } from "@/components/saju-landing";

export const metadata: Metadata = {
  title: "사주풀이 · sanjunior",
};

export default function SajuPage() {
  return (
    <div className="mx-auto mt-6 w-full max-w-[1000px]">
      <div className="mb-3 flex justify-end empty:hidden">
        <SajuAdminLink />
      </div>
      <SajuIdentity />
      <SajuExplorations />
    </div>
  );
}
