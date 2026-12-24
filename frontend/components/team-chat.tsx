"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, Send } from "lucide-react";
import { adminFetch } from "@/components/mail-manager";
import { ROBOT_COLORS, type ColorKey } from "@/components/team-member";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

// 백엔드 TeamMessage(Pydantic) 응답 구조와 동일합니다.
type TeamMessage = {
  message_id: number;
  nickname: string;
  color_key: ColorKey | null;
  message: string;
  created_at: string;
  is_own: boolean;
};

const REFRESH_MS = 2000;
const MESSAGE_MAX_LENGTH = 500;

function formatTime(value: string): string {
  return new Date(value).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/** 늦게 도착한 예전 목록이 방금 보낸 메시지를 지우지 않도록 번호로 합칩니다. */
function merge(current: TeamMessage[] | null, next: TeamMessage[]): TeamMessage[] {
  const byId = new Map([...(current ?? []), ...next].map((item) => [item.message_id, item]));
  return [...byId.values()].sort((a, b) => a.message_id - b.message_id);
}

/** 회의실 화이트보드를 누르면 열리는 팀 채팅입니다. */
export function TeamChat({ onClose }: { onClose: () => void }) {
  const [items, setItems] = useState<TeamMessage[] | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastId = items?.at(-1)?.message_id;

  const load = useCallback(
    () =>
      adminFetch<{ items: TeamMessage[] }>("/auth/team/messages")
        .then((response) => {
          setItems((current) => merge(current, response.items));
          setLoadError(null);
        })
        .catch((reason: unknown) => {
          setLoadError(reason instanceof Error ? reason.message : "채팅을 불러오지 못했습니다.");
        }),
    [],
  );

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  // 새 메시지가 오면 맨 아래로 내립니다.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [lastId]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || sending) return;
    setSending(true);
    setSendError(null);
    try {
      const saved = await adminFetch<TeamMessage>("/auth/team/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      setItems((current) => merge(current, [saved]));
      setDraft("");
    } catch (reason) {
      setSendError(reason instanceof Error ? reason.message : "메시지를 보내지 못했습니다.");
    } finally {
      setSending(false);
    }
  }

  const error = sendError ?? loadError;

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>회의실 채팅</DialogTitle>
          <DialogDescription>팀원과 관리자만 쓸 수 있는 실시간 채팅입니다. 대화는 저장되지 않고 잠시 뒤 사라집니다.</DialogDescription>
        </DialogHeader>
        <div
          ref={listRef}
          role="log"
          aria-label="채팅 내용"
          tabIndex={0}
          className="h-[45vh] overflow-y-auto rounded-lg border bg-muted/30 p-3"
        >
          {!items ? (
            !loadError && (
              <p role="status" className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                채팅을 불러오는 중입니다…
              </p>
            )
          ) : items.length === 0 ? (
            <p className="flex h-full items-center justify-center text-sm text-muted-foreground">첫 메시지를 남겨 보세요.</p>
          ) : (
            <ul className="grid gap-3">
              {items.map((item) => (
                <li key={item.message_id} className={`grid gap-1 ${item.is_own ? "justify-items-end" : "justify-items-start"}`}>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full bg-slate-400"
                      style={item.color_key ? { backgroundColor: ROBOT_COLORS[item.color_key].main } : undefined}
                    />
                    <span className="font-semibold text-foreground">{item.is_own ? `${item.nickname} (나)` : item.nickname}</span>
                    {formatTime(item.created_at)}
                  </span>
                  <span
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap ${
                      item.is_own ? "bg-primary text-primary-foreground" : "border bg-background"
                    }`}
                  >
                    {item.message}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <form onSubmit={send} className="flex gap-2">
          <Input
            aria-label="메시지"
            placeholder="메시지를 입력하세요"
            autoComplete="off"
            autoFocus
            maxLength={MESSAGE_MAX_LENGTH}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button type="submit" disabled={sending || !draft.trim()}>
            <Send aria-hidden="true" />
            보내기
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
