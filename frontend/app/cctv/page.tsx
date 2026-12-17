import type { Metadata } from "next";
import { CctvProfileReport } from "@/components/cctv-profile-report";
import { CrimeProfileReport } from "@/components/crime-profile-report";

export const metadata: Metadata = {
  title: "CCTV 프로파일링 · sanjunior",
};

export default function CctvPage() {
  return (
    <>
      <CctvProfileReport />
      <CrimeProfileReport />
    </>
  );
}
