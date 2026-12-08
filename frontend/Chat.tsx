import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiBaseUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

type Message = { role: string; text: string };

type ChatResponse = { answer: string };

/** 대화 목록과 질문 입력 폼을 관리하는 채팅 컴포넌트. */
export function Chat() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);

  const conversation = useRef<HTMLElement>(null);

  useEffect(() => {
    const panel = conversation.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [messages, sending]);

  async function sendQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!text || sending) return;

    setMessages((previous) => [...previous, { role: "나", text }]);
    setQuestion("");
    setSending(true);

    try {
      const apiBaseUrl = getApiBaseUrl();
      if (!apiBaseUrl) {
        setMessages((previous) => [
          ...previous,
          {
            role: "오류",
            text: "백엔드 서버 주소(VITE_API_BASE_URL)가 설정되지 않았습니다.",
          },
        ]);
        return;
      }

      const response = await fetch(`${apiBaseUrl}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text }),
      });
      if (!response.ok) throw new Error("요청 실패");

      const { answer }: ChatResponse = await response.json();
      setMessages((previous) => [
        ...previous,
        { role: "sanjunior", text: answer },
      ]);
    } catch {
      setMessages((previous) => [
        ...previous,
        { role: "오류", text: "백엔드에 연결할 수 없습니다." },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <section
        ref={conversation}
        role="log"
        aria-label="대화 기록"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto py-2 [overflow-wrap:anywhere]"
      >
        {messages.map((message, index) => (
          <article
            key={index}
            aria-label={message.role === "나" ? "내 질문" : message.role}
            className={cn(
              "text-sm leading-relaxed whitespace-pre-wrap",
              message.role === "나" &&
                "ml-auto w-fit max-w-[80%] rounded-xl bg-muted px-3.5 py-2",
              message.role === "오류" &&
                "rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2 text-destructive"
            )}
          >
            {message.role !== "나" && (
              <strong className="mb-1 block font-semibold">{message.role}</strong>
            )}
            <div>{message.text}</div>
          </article>
        ))}
        {sending && (
          <p className="text-sm text-muted-foreground">
            sanjunior가 답변을 준비하고 있습니다.
          </p>
        )}
      </section>
      <form
        onSubmit={sendQuestion}
        className="flex items-center gap-2 border-t pt-3"
      >
        <label htmlFor="question" className="shrink-0 text-sm font-medium">
          질문
        </label>
        <Input
          id="question"
          placeholder="한국 수도는 어디야?"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          required
          className="flex-1"
        />
        <Button disabled={sending} type="submit">
          {sending ? "응답 대기 중" : "보내기"}
        </Button>
      </form>
    </>
  );
}
