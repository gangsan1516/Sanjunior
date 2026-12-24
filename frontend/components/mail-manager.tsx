"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { BookUser, ChevronDown, ChevronLeft, ChevronRight, Loader2, Mail, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { fetchJson } from "@/lib/api";

export type InboxItem = {
  mail_id: string;
  reply_email: string;
  subject: string;
  created_at: string;
  status: string;
};

export type InboxPage = {
  total: number;
  new_count: number;
  page: number;
  page_size: number;
  items: InboxItem[];
};

type InboxDetail = {
  mail_id: string;
  reply_email: string;
  subject: string;
  created_at: string;
  message: string;
};

type SentItem = {
  mail_id: string;
  to_email: string;
  subject: string;
  created_at: string;
  status: string;
};

type SentPage = {
  total: number;
  page: number;
  page_size: number;
  items: SentItem[];
};

type SentDetail = {
  mail_id: string;
  to_email: string;
  subject: string;
  created_at: string;
  message: string;
};

type ComposeRequest = {
  to_email: string;
  subject: string;
  message: string;
};

type MailResult = {
  sent: boolean;
  mail_id: string;
};

type View = "list" | "sent" | "compose";
type Draft = ComposeRequest;

const PAGE_BLOCK = 10;
const EMPTY_DRAFT: Draft = { to_email: "", subject: "", message: "" };
const STATUS_LABELS: Record<string, string> = {
  delivered: "전달됨",
  sent: "발송됨",
  opened: "열람",
  bounced: "반송",
  complained: "스팸 신고",
  delivery_delayed: "지연",
};

// 관리자 API는 이메일 로그인 토큰(헤더) 또는 구글 로그인 쿠키로 인증합니다.
export function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  try {
    const token = sessionStorage.getItem("access_token");
    if (token) headers.set("Authorization", `Bearer ${token}`);
  } catch {
    // sessionStorage를 쓸 수 없으면 쿠키 인증만 사용합니다.
  }
  return fetchJson<T>(path, { ...init, headers, credentials: "include" });
}

function formatDate(value: string): string {
  // 시간대가 "+00"처럼 분 없이 오면 브라우저가 읽지 못하므로 "+00:00"으로 바꿉니다.
  const date = new Date(value.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00"));
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" });
}

function MailList({ onReply }: { onReply: (item: InboxDetail) => void }) {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<InboxPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, InboxDetail>>({});
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminFetch<InboxPage>(`/auth/mail/inbox?page=${page}`)
      .then((response) => {
        if (!active) return;
        setResult(response);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setResult(null);
        setError(reason instanceof Error ? reason.message : "메일 목록을 불러오지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, [page]);

  function toggle(mailId: string) {
    const next = openId === mailId ? null : mailId;
    setOpenId(next);
    setDetailError(null);
    if (next && !details[next]) {
      adminFetch<InboxDetail>(`/auth/mail/inbox/${encodeURIComponent(next)}`)
        .then((detail) => setDetails((current) => ({ ...current, [detail.mail_id]: detail })))
        .catch((reason: unknown) =>
          setDetailError(reason instanceof Error ? reason.message : "메일을 열지 못했습니다.")
        );
    }
  }

  if (error) {
    return <p role="alert" className="px-5 py-8 text-center text-sm text-destructive">{error}</p>;
  }
  if (!result) {
    return (
      <p role="status" className="flex items-center justify-center gap-2 px-5 py-8 text-sm text-muted-foreground">
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        메일 목록을 불러오는 중입니다…
      </p>
    );
  }

  const totalPages = Math.max(1, Math.ceil(result.total / result.page_size));

  return (
    <div>
      <p className="px-5 pt-4 text-xs text-muted-foreground">
        메일 보내기로 받은 문의 {result.total}건 · {page}/{totalPages} 페이지
      </p>
      {result.items.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">받은 문의가 없습니다.</p>
      ) : (
        <ul className="mt-2 divide-y border-y">
          {result.items.map((item, index) => {
            const number = result.total - (page - 1) * result.page_size - index;
            const open = openId === item.mail_id;
            const detail = details[item.mail_id];
            return (
              <li key={item.mail_id} className="jarvis-line" style={{ animationDelay: `${0.5 + index * 0.1}s` }}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggle(item.mail_id)}
                  className="flex w-full items-center gap-3 px-5 py-3 text-left text-sm hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className="w-8 shrink-0 text-xs text-muted-foreground">{number}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{item.reply_email || item.subject}</span>
                  <span className="hidden shrink-0 rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs text-emerald-300 sm:inline">
                    {STATUS_LABELS[item.status] ?? item.status}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDate(item.created_at)}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                  />
                </button>
                {open && (
                  <div className="bg-muted/30 px-5 pb-4 pt-1 text-sm">
                    {detail ? (
                      <>
                        <p className="whitespace-pre-wrap break-words leading-relaxed">{detail.message}</p>
                        <Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => onReply(detail)}>
                          <PenLine aria-hidden="true" />
                          답장 쓰기
                        </Button>
                      </>
                    ) : detailError ? (
                      <p role="alert" className="text-destructive">{detailError}</p>
                    ) : (
                      <p role="status" className="text-muted-foreground">불러오는 중…</p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <PageNav label="메일 목록 페이지" page={page} totalPages={totalPages} onPage={setPage} />
    </div>
  );
}

function PageNav({
  label,
  page,
  totalPages,
  onPage,
}: {
  label: string;
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
}) {
  const blockStart = Math.floor((page - 1) / PAGE_BLOCK) * PAGE_BLOCK + 1;
  const blockEnd = Math.min(blockStart + PAGE_BLOCK - 1, totalPages);
  const pageNumbers = Array.from({ length: blockEnd - blockStart + 1 }, (_, index) => blockStart + index);

  return (
    <nav aria-label={label} className="flex items-center justify-center gap-1 px-5 py-4">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="이전 10페이지"
        disabled={blockStart === 1}
        onClick={() => onPage(blockStart - 1)}
      >
        <ChevronLeft aria-hidden="true" />
      </Button>
      {pageNumbers.map((number) => (
        <Button
          key={number}
          type="button"
          size="sm"
          variant={number === page ? "default" : "ghost"}
          aria-current={number === page ? "page" : undefined}
          onClick={() => onPage(number)}
        >
          {number}
        </Button>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="다음 10페이지"
        disabled={blockEnd === totalPages}
        onClick={() => onPage(blockEnd + 1)}
      >
        <ChevronRight aria-hidden="true" />
      </Button>
    </nav>
  );
}

function SentList() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<SentPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, SentDetail>>({});
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminFetch<SentPage>(`/auth/mail/sent?page=${page}`)
      .then((response) => {
        if (!active) return;
        setResult(response);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setResult(null);
        setError(reason instanceof Error ? reason.message : "보낸 메일 목록을 불러오지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, [page]);

  function toggle(mailId: string) {
    const next = openId === mailId ? null : mailId;
    setOpenId(next);
    setDetailError(null);
    if (next && !details[next]) {
      adminFetch<SentDetail>(`/auth/mail/sent/${encodeURIComponent(next)}`)
        .then((detail) => setDetails((current) => ({ ...current, [detail.mail_id]: detail })))
        .catch((reason: unknown) =>
          setDetailError(reason instanceof Error ? reason.message : "메일을 열지 못했습니다.")
        );
    }
  }

  if (error) {
    return <p role="alert" className="px-5 py-8 text-center text-sm text-destructive">{error}</p>;
  }
  if (!result) {
    return (
      <p role="status" className="flex items-center justify-center gap-2 px-5 py-8 text-sm text-muted-foreground">
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        보낸 메일 목록을 불러오는 중입니다…
      </p>
    );
  }

  const totalPages = Math.max(1, Math.ceil(result.total / result.page_size));

  return (
    <div>
      <p className="px-5 pt-4 text-xs text-muted-foreground">
        메일 쓰기로 보낸 메일 {result.total}건 · {page}/{totalPages} 페이지
      </p>
      {result.items.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">보낸 메일이 없습니다.</p>
      ) : (
        <ul className="mt-2 divide-y border-y">
          {result.items.map((item, index) => {
            const number = result.total - (page - 1) * result.page_size - index;
            const open = openId === item.mail_id;
            const detail = details[item.mail_id];
            return (
              <li key={item.mail_id} className="jarvis-line" style={{ animationDelay: `${0.5 + index * 0.1}s` }}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggle(item.mail_id)}
                  className="flex w-full items-center gap-3 px-5 py-3 text-left text-sm hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className="w-8 shrink-0 text-xs text-muted-foreground">{number}</span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{item.subject}</span>
                    <span className="ml-2 text-xs text-muted-foreground">받는 사람 {item.to_email}</span>
                  </span>
                  <span className="hidden shrink-0 rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs text-emerald-300 sm:inline">
                    {STATUS_LABELS[item.status] ?? item.status}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDate(item.created_at)}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                  />
                </button>
                {open && (
                  <div className="bg-muted/30 px-5 pb-4 pt-1 text-sm">
                    {detail ? (
                      <p className="whitespace-pre-wrap break-words leading-relaxed">{detail.message}</p>
                    ) : detailError ? (
                      <p role="alert" className="text-destructive">{detailError}</p>
                    ) : (
                      <p role="status" className="text-muted-foreground">불러오는 중…</p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <PageNav label="보낸 메일 페이지" page={page} totalPages={totalPages} onPage={setPage} />
    </div>
  );
}

function MailCompose({ initial, onSent }: { initial: Draft; onSent: () => void }) {
  const [draft, setDraft] = useState<Draft>(initial);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setMessage(null);
    try {
      await adminFetch<MailResult>("/auth/mail/compose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to_email: draft.to_email.trim(),
          subject: draft.subject.trim(),
          message: draft.message.trim(),
        } satisfies ComposeRequest),
      });
      setDraft(EMPTY_DRAFT);
      setMessage({ error: false, text: "메일을 보냈습니다." });
      onSent();
    } catch (reason) {
      setMessage({ error: true, text: reason instanceof Error ? reason.message : "메일을 보내지 못했습니다." });
    } finally {
      setSending(false);
    }
  }

  const canSend =
    draft.to_email.trim() !== "" && draft.subject.trim() !== "" && draft.message.trim() !== "" && !sending;

  return (
    <form onSubmit={submit} className="space-y-4 px-5 py-4">
      <div className="space-y-2">
        <Label htmlFor="compose-to" className="text-xs text-muted-foreground">받는 사람</Label>
        <Input
          id="compose-to"
          type="email"
          placeholder="you@example.com"
          value={draft.to_email}
          onChange={(event) => setDraft({ ...draft, to_email: event.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="compose-subject" className="text-xs text-muted-foreground">제목</Label>
        <Input
          id="compose-subject"
          value={draft.subject}
          onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="compose-message" className="text-xs text-muted-foreground">내용</Label>
        <Textarea
          id="compose-message"
          rows={8}
          value={draft.message}
          onChange={(event) => setDraft({ ...draft, message: event.target.value })}
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <p
          role={message?.error ? "alert" : "status"}
          className={message?.error ? "text-xs text-destructive" : "text-xs text-muted-foreground"}
        >
          {message?.text ?? "보낸 메일의 회신은 gang@sanjunior.com으로 받습니다."}
        </p>
        <Button type="submit" disabled={!canSend}>
          {sending && <Loader2 aria-hidden="true" className="animate-spin" />}
          보내기
        </Button>
      </div>
    </form>
  );
}

export function MailManager({ initialTo }: { initialTo: string }) {
  const [view, setView] = useState<View>(initialTo ? "compose" : "list");
  const [draft, setDraft] = useState<Draft>({ ...EMPTY_DRAFT, to_email: initialTo });
  const [composeKey, setComposeKey] = useState(0);

  function openCompose(next: Draft) {
    setDraft(next);
    setComposeKey((key) => key + 1);
    setView("compose");
  }

  return (
    <section aria-label="메일 관리" className="overflow-hidden rounded-xl border">
      <div className="flex flex-wrap items-center gap-2 border-b px-5 py-3">
        <h2 className="mr-2 flex items-center gap-2 text-base font-bold">
          <Mail aria-hidden="true" className="size-4 text-cyan-300" />
          메일 관리
        </h2>
        <Button
          type="button"
          size="sm"
          variant={view === "list" ? "default" : "outline"}
          aria-pressed={view === "list"}
          onClick={() => setView("list")}
        >
          메일 목록
        </Button>
        <Button
          type="button"
          size="sm"
          variant={view === "sent" ? "default" : "outline"}
          aria-pressed={view === "sent"}
          onClick={() => setView("sent")}
        >
          보낸 메일
        </Button>
        <Button
          type="button"
          size="sm"
          variant={view === "compose" ? "default" : "outline"}
          aria-pressed={view === "compose"}
          onClick={() => openCompose(EMPTY_DRAFT)}
        >
          메일 쓰기
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link href="/admin/contacts">
            <BookUser aria-hidden="true" />
            주소록
          </Link>
        </Button>
      </div>
      {view === "list" ? (
        <MailList
          onReply={(detail) =>
            openCompose({ to_email: detail.reply_email, subject: `Re: ${detail.subject}`, message: "" })
          }
        />
      ) : view === "sent" ? (
        <SentList />
      ) : (
        <MailCompose key={composeKey} initial={draft} onSent={() => setView("sent")} />
      )}
    </section>
  );
}
