"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, CircleCheck, CircleX, Loader2 } from "lucide-react";
import { fetchJson } from "@/lib/api";
import { ADMIN_PATH, SAJU_FOUR_PILLARS_PATH, SAJU_PATH } from "@/lib/routes";

type ApiSpec = {
  paths?: Record<string, unknown>;
};

type ApiStatus =
  | { state: "checking" }
  | { state: "ready" }
  | { state: "missing" }
  | { state: "error"; message: string };

const SAJU_API_PATH = "/saju";

const SAJU_PAGES = [
  { href: SAJU_PATH, title: "사주풀이 첫 화면", description: "나의 결 탐색 로봇들이 모여 있는 소개 화면입니다." },
  { href: SAJU_FOUR_PILLARS_PATH, title: "사주팔자", description: "생년월일시를 넣으면 백엔드 사주 API로 팔자를 계산합니다." },
];

function StatusLine({ status }: { status: ApiStatus }) {
  if (status.state === "checking") {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        백엔드 사주 API를 확인하는 중입니다…
      </p>
    );
  }
  if (status.state === "ready") {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
        <CircleCheck aria-hidden="true" className="size-4" />
        백엔드에 사주 API(POST {SAJU_API_PATH})가 있습니다.
      </p>
    );
  }
  return (
    <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
      <CircleX aria-hidden="true" className="size-4" />
      {status.state === "missing"
        ? `백엔드에 사주 API(POST ${SAJU_API_PATH})가 없어 사주팔자 결과를 볼 수 없습니다.`
        : `백엔드 상태를 확인하지 못했습니다. (${status.message})`}
    </p>
  );
}

export function SajuAdmin() {
  const [status, setStatus] = useState<ApiStatus>({ state: "checking" });

  useEffect(() => {
    let active = true;
    fetchJson<ApiSpec>("/openapi.json")
      .then((spec) => {
        if (active) setStatus({ state: spec.paths?.[SAJU_API_PATH] ? "ready" : "missing" });
      })
      .catch((reason: unknown) => {
        if (active) {
          setStatus({
            state: "error",
            message: reason instanceof Error ? reason.message : "알 수 없는 오류",
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section aria-labelledby="saju-admin-title" className="mx-auto w-full max-w-3xl py-6">
      <Link
        href={ADMIN_PATH}
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        AI 비서 식당
      </Link>
      <div className="overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm">
        <div className="bg-[#6366f1] px-6 py-4 text-center">
          <p className="text-xs font-medium tracking-widest text-white/80">점쟁이 담당</p>
          <h1 id="saju-admin-title" className="text-3xl font-extrabold text-white sm:text-4xl">
            사주 관리
          </h1>
        </div>
        <div className="border-b px-5 py-4">
          <h2 className="mb-2 text-sm font-bold">백엔드 연결 상태</h2>
          <StatusLine status={status} />
        </div>
        <ul className="divide-y">
          {SAJU_PAGES.map((page) => (
            <li key={page.href}>
              <Link
                href={page.href}
                className="flex items-center gap-3 px-5 py-4 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{page.title}</span>
                  <span className="block text-xs text-muted-foreground">
                    {page.href} · {page.description}
                  </span>
                </span>
                <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
