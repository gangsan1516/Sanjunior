"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ChevronLeft, ChartNoAxesColumn, Loader2, Mail, PenLine, Reply } from "lucide-react";
import { adminFetch } from "@/components/mail-manager";
import { DevBriefing, JARVIS_STYLE, JarvisCore } from "@/components/jarvis";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type TeamMailItem = {
  mail_id: string;
  from_name: string;
  subject: string;
  snippet: string;
  received_at: string;
  is_unread: boolean;
};

type TeamMailPage = { connected: boolean; items: TeamMailItem[]; next_page_token: string | null };

type TeamMailDetail = {
  mail_id: string;
  from_name: string;
  from_email: string;
  reply_email: string;
  subject: string;
  received_at: string;
  message: string;
};

type TeamMailSend = { to_email: string; subject: string; message: string; reply_mail_id: string | null };

const EMPTY_DRAFT: TeamMailSend = { to_email: "", subject: "", message: "", reply_mail_id: null };
const RESULT_MESSAGES: Record<string, string> = {
  cancelled: "메일 연결을 취소했습니다.",
  failed: "메일을 연결하지 못했습니다. 다시 시도해 주세요.",
};

function formatDate(value: string): string {
  return new Date(value).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" });
}

function messageOf(reason: unknown): string {
  return reason instanceof Error ? reason.message : "메일을 불러오지 못했습니다.";
}

function replyDraft(mail: TeamMailDetail): TeamMailSend {
  const subject = /^re:/i.test(mail.subject) ? mail.subject : `Re: ${mail.subject}`;
  return { to_email: mail.reply_email, subject: subject.slice(0, 200), message: "", reply_mail_id: mail.mail_id };
}

/** 자비스가 말하는 메일 보고입니다. 받은 메일함의 첫 화면에 있는 메일만 셉니다. */
function reportOf(inbox: TeamMailPage | null, failed: boolean): string {
  if (!inbox) return failed ? "메일을 확인하지 못했습니다." : "메일함을 확인하고 있습니다.";
  if (!inbox.connected) return "아직 메일이 연결되지 않았습니다. 연결해 주시면 바로 보고하겠습니다.";
  const [latest] = inbox.items;
  if (!latest) return "새로 보고드릴 메일이 없습니다.";
  const unread = inbox.items.filter((item) => item.is_unread).length;
  const count = unread > 0 ? `안 읽은 메일이 ${unread}통 있습니다.` : "안 읽은 메일은 없습니다.";
  return `최근 메일 ${inbox.items.length}통 중 ${count} 가장 최근 메일은 ${latest.from_name}에게서 온 “${latest.subject}”입니다.`;
}

/** 자비스 창입니다. 본인 메일을 보고하고, 관리자에게는 지난밤 개발 보고를 먼저 보고합니다. result는 구글 연결 화면에서 돌아온 결과입니다. */
export function TeamMail({
  nickname,
  isAdmin,
  result,
  onClose,
}: {
  nickname: string;
  isAdmin: boolean;
  result: string | null;
  onClose: () => void;
}) {
  const [briefing, setBriefing] = useState(isAdmin && result === null);
  const [briefingSpeech, setBriefingSpeech] = useState("지난밤 개발 보고를 준비하고 있습니다.");
  const [inbox, setInbox] = useState<TeamMailPage | null>(null);
  const [detail, setDetail] = useState<TeamMailDetail | null>(null);
  const [draft, setDraft] = useState<TeamMailSend | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>((result && RESULT_MESSAGES[result]) ?? null);

  const load = useCallback((pageToken: string | null) => {
    const query = pageToken ? `?page_token=${encodeURIComponent(pageToken)}` : "";
    return adminFetch<TeamMailPage>(`/auth/team/mail/inbox${query}`).then((page) =>
      setInbox((current) => (pageToken && current ? { ...page, items: [...current.items, ...page.items] } : page)),
    );
  }, []);

  useEffect(() => {
    load(null).catch((reason: unknown) => setError(messageOf(reason)));
  }, [load]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setBusy(false);
    }
  }

  const connect = () =>
    run(async () => {
      const { login_url } = await adminFetch<{ login_url: string }>("/auth/team/mail/connect", { method: "POST" });
      window.location.assign(login_url);
    });

  const disconnect = () =>
    run(async () => {
      await adminFetch<{ connected: boolean }>("/auth/team/mail/disconnect", { method: "POST" });
      setDetail(null);
      setInbox({ connected: false, items: [], next_page_token: null });
    });

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      await adminFetch<{ sent: boolean }>("/auth/team/mail/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      setDraft(null);
      setNotice("메일을 보냈습니다.");
    });
  }

  function write(next: TeamMailSend | null) {
    setError(null);
    setNotice(null);
    setDraft(next);
  }

  const open = (mailId: string) =>
    run(async () => setDetail(await adminFetch<TeamMailDetail>(`/auth/team/mail/inbox/${encodeURIComponent(mailId)}`)));

  const report = briefing ? briefingSpeech : reportOf(inbox, error !== null);

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="jarvis dark max-h-[85vh] grid-rows-[auto_auto_minmax(0,1fr)] sm:max-w-3xl">
        <DialogHeader className="flex-row items-center gap-4 pr-8 text-left">
          <style>{JARVIS_STYLE}</style>
          <JarvisCore />
          <div className="grid min-w-0 gap-1.5">
            <DialogTitle className="tracking-[0.3em] text-cyan-300">자비스</DialogTitle>
            <p role="status" className="text-base leading-relaxed font-medium break-words">
              <span key={report} className="jarvis-speech block">{`${nickname} 님, ${report}`}</span>
            </p>
            <DialogDescription className="text-xs">
              {briefing ? "개발 보고는 관리자만 볼 수 있습니다." : "내 메일은 나만 볼 수 있습니다. 관리자와 다른 팀원에게는 보이지 않습니다."}
            </DialogDescription>
          </div>
        </DialogHeader>
        <div className="grid gap-2">
          {isAdmin && (
            <div className="flex gap-2">
              <Button type="button" size="sm" variant={briefing ? "default" : "outline"} aria-pressed={briefing} onClick={() => setBriefing(true)}>
                <ChartNoAxesColumn aria-hidden="true" />
                개발 보고
              </Button>
              <Button type="button" size="sm" variant={briefing ? "outline" : "default"} aria-pressed={!briefing} onClick={() => setBriefing(false)}>
                <Mail aria-hidden="true" />
                내 메일
              </Button>
            </div>
          )}
          {!briefing && error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {!briefing && notice && <p role="status" className="text-sm font-medium text-emerald-300">{notice}</p>}
        </div>
        <div className="overflow-y-auto">
          {briefing ? (
            <DevBriefing onSpeech={setBriefingSpeech} />
          ) : !inbox ? (
            !error && (
              <p role="status" className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                메일을 불러오는 중입니다…
              </p>
            )
          ) : !inbox.connected ? (
            <div className="grid justify-items-center gap-4 py-8 text-center text-sm">
              <p>
                아직 메일이 연결되지 않았습니다.
                <br />
                회사 메일이 도착하는 Gmail 계정을 연결하면 자비스에게서 메일을 보고 쓸 수 있습니다.
              </p>
              <Button type="button" disabled={busy} onClick={() => void connect()}>
                <Mail aria-hidden="true" />
                구글 계정으로 연결하기
              </Button>
              <p className="text-xs text-muted-foreground">메일을 읽고 보내는 데만 쓰고, 지우지는 않습니다.</p>
            </div>
          ) : draft ? (
            <form onSubmit={send} className="grid gap-4 p-1">
              <div className="grid gap-2">
                <Label htmlFor="team-mail-to">받는 사람</Label>
                <Input
                  id="team-mail-to"
                  type="email"
                  maxLength={254}
                  value={draft.to_email}
                  onChange={(event) => setDraft({ ...draft, to_email: event.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="team-mail-subject">제목</Label>
                <Input
                  id="team-mail-subject"
                  maxLength={200}
                  value={draft.subject}
                  onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="team-mail-message">내용</Label>
                <Textarea
                  id="team-mail-message"
                  rows={8}
                  maxLength={10000}
                  value={draft.message}
                  onChange={(event) => setDraft({ ...draft, message: event.target.value })}
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" disabled={busy} onClick={() => write(null)}>취소</Button>
                <Button type="submit" disabled={busy}>{busy ? "보내는 중..." : "보내기"}</Button>
              </div>
            </form>
          ) : detail ? (
            <article className="grid gap-3 text-sm">
              <div className="flex justify-between gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setDetail(null)}>
                  <ChevronLeft aria-hidden="true" />
                  목록으로
                </Button>
                <Button type="button" size="sm" onClick={() => write(replyDraft(detail))}>
                  <Reply aria-hidden="true" />
                  답장 쓰기
                </Button>
              </div>
              <h3 className="text-base font-bold break-words">{detail.subject}</h3>
              <p className="text-xs break-words text-muted-foreground">
                {detail.from_name} {detail.from_email && `<${detail.from_email}>`} · {formatDate(detail.received_at)}
              </p>
              <p className="border-t pt-3 leading-relaxed break-words whitespace-pre-wrap">{detail.message || "글자로 된 본문이 없습니다."}</p>
            </article>
          ) : (
            <>
              <div className="flex justify-end pb-3">
                <Button type="button" size="sm" onClick={() => write(EMPTY_DRAFT)}>
                  <PenLine aria-hidden="true" />
                  메일 쓰기
                </Button>
              </div>
              {inbox.items.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">받은 메일이 없습니다.</p>
              ) : (
                <ul className="divide-y border-y">
                  {inbox.items.map((item) => (
                    <li key={item.mail_id}>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void open(item.mail_id)}
                        className="grid w-full gap-0.5 px-2 py-3 text-left text-sm hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <span className="flex items-center gap-2">
                          {item.is_unread && <span role="img" aria-label="안 읽음" className="size-2 shrink-0 rounded-full bg-cyan-300" />}
                          <span className={`min-w-0 flex-1 truncate ${item.is_unread ? "font-bold" : ""}`}>{item.from_name}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{formatDate(item.received_at)}</span>
                        </span>
                        <span className={`truncate ${item.is_unread ? "font-semibold" : ""}`}>{item.subject}</span>
                        <span className="truncate text-xs text-muted-foreground">{item.snippet}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex justify-between gap-2 pt-3">
                <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void disconnect()}>
                  연결 끊기
                </Button>
                {inbox.next_page_token && (
                  <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void run(() => load(inbox.next_page_token))}>
                    더 보기
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
