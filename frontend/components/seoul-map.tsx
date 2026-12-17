"use client";

import { useEffect, useState } from "react";
import { fetchJson } from "@/lib/api";

// 백엔드 SeoulMapModel(Pydantic) 응답 구조와 동일합니다.
type SeoulMapResponse = { html: string };

export function SeoulMap() {
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJson<SeoulMapResponse>("/seoul-map")
      .then((data) => setHtml(data.html))
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : "서울 지도를 불러오지 못했습니다."
        )
      );
  }, []);

  return (
    <section
      aria-label="서울시 자치구별 CCTV·범죄 지도"
      className="mx-auto mt-6 w-full max-w-[1180px]"
    >
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {!error && !html && (
        <p role="status" className="text-sm text-muted-foreground">
          서울 지도를 불러오는 중입니다.
        </p>
      )}
      {html && (
        <iframe
          title="서울시 자치구별 CCTV·범죄 지도"
          srcDoc={html}
          sandbox="allow-scripts"
          className="h-[900px] w-full rounded-2xl border"
        />
      )}
    </section>
  );
}
