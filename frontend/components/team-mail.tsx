"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, Loader2, Mail } from "lucide-react";
import { adminFetch } from "@/components/mail-manager";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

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
  subject: string;
  received_at: string;
  message: string;
};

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

/** 비서가 보여 주는 본인 메일입니다. result는 구글 연결 화면에서 돌아온 결과입니다. */
export function TeamMail({ nickname, result, onClose }: { nickname: string; result: string | null; onClose: () => void }) {
  const [inbox, setInbox] = useState<TeamMailPage | null>(null);
  const [detail, setDetail] = useState<TeamMailDetail | null>(null);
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

  const open = (mailId: string) =>
    run(async () => setDetail(await adminFetch<TeamMailDetail>(`/auth/team/mail/inbox/${encodeURIComponent(mailId)}`)));

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-h-[85vh] grid-rows-[auto_auto_minmax(0,1fr)] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{`${nickname} 비서의 메일 보고`}</DialogTitle>
          <DialogDescription>내 메일은 나만 볼 수 있습니다. 관리자와 다른 팀원에게는 보이지 않습니다.</DialogDescription>
        </DialogHeader>
        <div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}</div>
        <div className="overflow-y-auto">
          {!inbox ? (
            !error && (
              <p role="status" className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                비서가 메일을 확인하는 중입니다…
              </p>
            )
          ) : !inbox.connected ? (
            <div className="grid justify-items-center gap-4 py-8 text-center text-sm">
              <p>
                아직 메일이 연결되지 않았습니다.
                <br />
                회사 메일이 도착하는 Gmail 계정을 연결하면 비서가 받은편지함을 보여 드립니다.
              </p>
              <Button type="button" disabled={busy} onClick={() => void connect()}>
                <Mail aria-hidden="true" />
                내 Gmail 연결하기
              </Button>
              <p className="text-xs text-muted-foreground">읽기만 할 수 있고, 메일을 보내거나 지울 수 없습니다.</p>
            </div>
          ) : detail ? (
            <article className="grid gap-3 text-sm">
              <Button type="button" variant="ghost" size="sm" className="justify-self-start" onClick={() => setDetail(null)}>
                <ChevronLeft aria-hidden="true" />
                목록으로
              </Button>
              <h3 className="text-base font-bold break-words">{detail.subject}</h3>
              <p className="text-xs break-words text-muted-foreground">
                {detail.from_name} {detail.from_email && `<${detail.from_email}>`} · {formatDate(detail.received_at)}
              </p>
              <p className="border-t pt-3 leading-relaxed break-words whitespace-pre-wrap">{detail.message || "글자로 된 본문이 없습니다."}</p>
            </article>
          ) : (
            <>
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
                          {item.is_unread && <span role="img" aria-label="안 읽음" className="size-2 shrink-0 rounded-full bg-blue-500" />}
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
