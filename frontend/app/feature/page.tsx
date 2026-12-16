import type { Metadata } from "next";
import Link from "next/link";
import { FileUploadTemplate } from "@/components/file-upload-template";
import { Button } from "@/components/ui/button";
import { CCTV_PATH } from "@/lib/routes";

export const metadata: Metadata = {
  title: "피처 작업 · sanjunior",
};

export default function FeaturePage() {
  return (
    <div className="mx-auto mt-6 w-full max-w-[720px] space-y-4">
      <FileUploadTemplate />
      <Button variant="outline" asChild>
        <Link href={CCTV_PATH}>CCTV 설치현황 프로파일링 보기</Link>
      </Button>
    </div>
  );
}
