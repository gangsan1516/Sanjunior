import type { Metadata } from "next";
import { FileUploadTemplate } from "@/components/file-upload-template";

export const metadata: Metadata = {
  title: "피처 작업 · sanjunior",
};

export default function FeaturePage() {
  return (
    <div className="mx-auto mt-6 w-full max-w-[720px]">
      <FileUploadTemplate />
    </div>
  );
}
