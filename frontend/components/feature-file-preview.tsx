"use client";

import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { fetchJson } from "@/lib/api";

// 백엔드 FeatureFilePreview(Pydantic) 응답 구조와 동일합니다.
type FeatureFilePreviewData = {
  file_name: string;
  total_rows: number;
  total_columns: number;
  rows: string[][];
};

// 파일이 바뀌면 부모가 key를 바꿔 새로 마운트합니다.
export function FeatureFilePreview({ fileName }: { fileName: string }) {
  const [preview, setPreview] = useState<FeatureFilePreviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJson<FeatureFilePreviewData>(
      `/feature/preview?file_name=${encodeURIComponent(fileName)}`
    )
      .then(setPreview)
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : "미리보기를 불러오지 못했습니다."
        )
      );
  }, [fileName]);

  return (
    <section aria-label="파일 미리보기" className="space-y-2 pt-2">
      <h3 className="text-sm font-semibold">미리보기</h3>
      <p className="break-all text-xs text-muted-foreground">{fileName}</p>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      {!error && !preview && (
        <p role="status" className="text-xs text-muted-foreground">
          미리보기를 불러오는 중입니다.
        </p>
      )}
      {preview && (
        <>
          <p className="text-xs text-muted-foreground">
            전체 {preview.total_rows.toLocaleString("ko-KR")}행 ·{" "}
            {preview.total_columns.toLocaleString("ko-KR")}열 중 앞{" "}
            {preview.rows.length}행 · {preview.rows[0].length}열
          </p>
          <div className="rounded-xl border">
            <Table aria-label={`${fileName} 미리보기`}>
              <TableBody>
                {preview.rows.map((row, rowIndex) => (
                  <TableRow key={rowIndex}>
                    {row.map((value, columnIndex) => (
                      <TableCell
                        key={columnIndex}
                        title={value}
                        className="max-w-60 truncate text-xs"
                      >
                        {value}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </section>
  );
}
