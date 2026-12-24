"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Save, Send } from "lucide-react";
import { DevReportHologram, JARVIS_STYLE, JarvisCore, speechOf } from "@/components/jarvis";
import { adminFetch } from "@/components/mail-manager";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type DevReportSettings = {
  repository: string;
  to_email: string;
  is_enabled: boolean;
};

type DevReportSection = {
  section_key: "working" | "broken" | "next_step" | "evidence";
  title: string;
  count: number;
  lines: { text: string; url: string | null }[];
};

export type DevReport = {
  report_id: number;
  report_date: string;
  trigger_key: "schedule" | "manual";
  status_key: "running" | "sent" | "failed";
  repository: string;
  to_email: string;
  message: string;
  sections: DevReportSection[];
  error_message: string | null;
  created_at: string;
};

export type DevReportList = {
  items: DevReport[];
};

const TRIGGER_LABELS: Record<DevReport["trigger_key"], string> = { schedule: "아침 7시 예약", manual: "직접 실행" };
const STATUS_LABELS: Record<DevReport["status_key"], string> = { running: "작성 중", sent: "메일 보냄", failed: "메일 실패" };

function formatDate(value: string): string {
  return new Date(value).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Seoul" });
}

function errorText(reason: unknown): string {
  return reason instanceof Error ? reason.message : "요청을 처리하지 못했습니다.";
}

function SettingsForm({ initial }: { initial: DevReportSettings }) {
  const [settings, setSettings] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function change(values: Partial<DevReportSettings>) {
    setSettings((current) => ({ ...current, ...values }));
    setSaved(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const body: DevReportSettings = { ...settings, repository: settings.repository.trim(), to_email: settings.to_email.trim() };
      setSettings(
        await adminFetch<DevReportSettings>("/auth/dev-report/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      setSaved(true);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="dev-report-repository">GitHub 저장소 (계정/저장소이름)</Label>
        <Input
          id="dev-report-repository"
          required
          pattern="[A-Za-z0-9][A-Za-z0-9\-]*/[A-Za-z0-9_.\-]+"
          title="계정/저장소이름 형식으로 적어 주세요."
          value={settings.repository}
          onChange={(event) => change({ repository: event.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="dev-report-email">보고 받을 메일 주소</Label>
        <Input
          id="dev-report-email"
          type="email"
          required
          value={settings.to_email}
          onChange={(event) => change({ to_email: event.target.value })}
        />
      </div>
      <div className="flex items-center gap-2">
        <Checkbox
          id="dev-report-enabled"
          checked={settings.is_enabled}
          onCheckedChange={(checked) => change({ is_enabled: checked === true })}
        />
        <Label htmlFor="dev-report-enabled">매일 아침 7시(한국 시간)에 보내기</Label>
      </div>
      <Button type="submit" variant="outline" disabled={saving}>
        {saving ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Save aria-hidden="true" />}
        설정 저장
      </Button>
      {saved && (
        <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">
          설정을 저장했습니다.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

/** 보고 설정과 저장된 보고 목록입니다. open이면 보고서가 홀로그램 창으로 나옵니다. */
export function DevReportPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [settings, setSettings] = useState<DevReportSettings | null>(null);
  const [reports, setReports] = useState<DevReport[] | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminFetch<DevReportSettings>("/auth/dev-report/settings"),
      adminFetch<DevReportList>("/auth/dev-report/reports"),
    ])
      .then(([nextSettings, list]) => {
        if (!active) return;
        setSettings(nextSettings);
        setReports(list.items);
      })
      .catch((reason: unknown) => {
        if (active) setError(errorText(reason));
      });
    return () => {
      active = false;
    };
  }, []);

  async function runNow() {
    setRunning(true);
    setError(null);
    try {
      const report = await adminFetch<DevReport>("/auth/dev-report/run", { method: "POST" });
      setReports((current) => [report, ...(current ?? [])]);
      setOpenId(report.report_id);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setRunning(false);
    }
  }

  const selected = reports?.find((report) => report.report_id === openId) ?? reports?.[0];
  const speech = running
    ? "대표님, 새 보고를 만들고 있습니다."
    : reports
      ? `대표님, ${speechOf(selected)}`
      : error
        ? "보고를 불러오지 못했습니다."
        : "지난밤 개발 보고를 준비하고 있습니다.";

  return (
    <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
      {error && !open && (
        <p role="alert" className="text-sm text-destructive md:col-span-2">
          {error}
        </p>
      )}
      <section aria-label="보고 설정" className="rounded-2xl border bg-card p-5">
        <h2 className="mb-4 text-lg font-bold">보고 설정</h2>
        {settings ? <SettingsForm initial={settings} /> : <p className="text-sm text-muted-foreground">설정을 기다리는 중입니다.</p>}
        <p className="mt-4 text-sm text-muted-foreground">
          전날 18시부터 당일 7시까지 기본 브랜치의 커밋과 PR, 문제를 읽기만 합니다. 코드 수정, 병합, 배포는 하지 않습니다.
        </p>
      </section>
      {reports && reports.length > 0 && (
        <section aria-label="저장된 보고" className="rounded-2xl border bg-card p-5">
          <h2 className="mb-3 text-lg font-bold">저장된 보고</h2>
          <ul className="space-y-1">
            {reports.map((report) => (
              <li key={report.report_id}>
                <button
                  type="button"
                  onClick={() => {
                    setOpenId(report.report_id);
                    onOpenChange(true);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  <span className="block">{report.report_date}</span>
                  <span className="block text-muted-foreground">
                    {formatDate(report.created_at)} {STATUS_LABELS[report.status_key]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Dialog
        open={open}
        onOpenChange={(isOpen) => {
          // 닫으면 고른 날짜를 잊고, 다음에는 다시 최신 보고부터 보여 줍니다.
          if (!isOpen) setOpenId(null);
          onOpenChange(isOpen);
        }}
      >
        <DialogContent className="jarvis dark max-h-[88vh] grid-rows-[auto_auto_minmax(0,1fr)] sm:max-w-3xl">
          <DialogHeader className="flex-row items-center gap-4 pr-8 text-left">
            <style>{JARVIS_STYLE}</style>
            <JarvisCore />
            <div className="grid min-w-0 gap-1.5">
              <DialogTitle className="tracking-widest text-cyan-300">자비스의 지난밤 개발 보고</DialogTitle>
              <p role="status" className="text-base leading-relaxed font-medium break-words">
                <span key={speech} className="jarvis-speech block">{speech}</span>
              </p>
              <DialogDescription className="text-xs break-words">
                {selected
                  ? `${selected.repository}, ${TRIGGER_LABELS[selected.trigger_key]}, ${STATUS_LABELS[selected.status_key]} (${selected.to_email})`
                  : "개발 보고는 관리자만 볼 수 있습니다."}
              </DialogDescription>
            </div>
          </DialogHeader>
          <div className="grid justify-items-end gap-2">
            <Button type="button" size="sm" onClick={() => void runNow()} disabled={running || !settings}>
              {running ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Send aria-hidden="true" />}
              {running ? "보고 만드는 중" : "지금 실행하고 메일 보내기"}
            </Button>
            {error && <p role="alert" className="justify-self-start text-sm text-destructive">{error}</p>}
          </div>
          <div className="overflow-y-auto p-1">{selected && <DevReportHologram key={selected.report_id} report={selected} />}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
