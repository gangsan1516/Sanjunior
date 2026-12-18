"use client";

import { useState, type ChangeEvent } from "react";
import { Copy, FileText, Loader2, Mail, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { fetchJson } from "@/lib/api";
import { useUiStore } from "@/stores/ui-store";

const CONTACT_EMAIL = "gang@sanjunior.com";
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

type MailAttachment = {
  file_name: string;
  content_base64: string;
};

type MailRequest = {
  reply_email: string;
  message: string;
  attachments: MailAttachment[];
};

type MailResult = {
  sent: boolean;
  mail_id: string;
};

type SendStatus =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "sent" }
  | { state: "error"; message: string };

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(new Error(`${file.name}: 파일을 읽지 못했습니다.`));
    reader.readAsDataURL(file);
  });
}

function EmailComposerForm() {
  const [replyEmail, setReplyEmail] = useState("");
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<SendStatus>({ state: "idle" });

  const sending = status.state === "sending";
  const canSend = replyEmail.trim() !== "" && message.trim() !== "" && !sending;

  async function sendMail() {
    const totalBytes = attachments.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > MAX_ATTACHMENT_BYTES) {
      setStatus({ state: "error", message: "첨부파일은 합계 10MB까지 보낼 수 있습니다." });
      return;
    }
    setStatus({ state: "sending" });
    try {
      const body: MailRequest = {
        reply_email: replyEmail.trim(),
        message: message.trim(),
        attachments: await Promise.all(
          attachments.map(async (file) => ({
            file_name: file.name,
            content_base64: await readBase64(file),
          }))
        ),
      };
      await fetchJson<MailResult>("/mail/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setReplyEmail("");
      setMessage("");
      setAttachments([]);
      setStatus({ state: "sent" });
    } catch (error) {
      setStatus({
        state: "error",
        message: error instanceof Error ? error.message : "메일을 보내지 못했습니다.",
      });
    }
  }

  async function copyRecipientEmail() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopyMessage("메일 주소를 복사했습니다.");
    } catch {
      setCopyMessage("복사하지 못했습니다. 메일 주소를 직접 복사해 주세요.");
    }
  }

  function addAttachments(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.currentTarget.files ?? []);
    if (attachments.length + selectedFiles.length > 3) {
      setAttachmentError("첨부파일은 최대 3개까지 선택할 수 있습니다.");
    } else {
      setAttachments((current) => [...current, ...selectedFiles]);
      setAttachmentError(null);
    }
    event.currentTarget.value = "";
  }

  function removeAttachment(index: number) {
    setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  return (
    <>
      <div className="rounded-xl border p-4">
        <p className="text-xs text-muted-foreground">
          받는 사람 · 클릭하면 메일 주소가 복사됩니다
        </p>
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={copyRecipientEmail}
            className="text-sm font-semibold underline underline-offset-2"
          >
            {CONTACT_EMAIL}
          </button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="받는 사람 주소 복사"
            onClick={copyRecipientEmail}
          >
            <Copy aria-hidden="true" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          아래 내용을 작성해 보내기를 누르면 이 주소로 메일이 전송됩니다.
        </p>
        {copyMessage && (
          <p role="status" className="mt-2 text-xs text-muted-foreground">
            {copyMessage}
          </p>
        )}
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reply-email" className="text-xs text-muted-foreground">
            회신받을 이메일
          </Label>
          <Input
            id="reply-email"
            type="email"
            placeholder="you@example.com"
            value={replyEmail}
            onChange={(event) => setReplyEmail(event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email-message" className="text-xs text-muted-foreground">
            내용
          </Label>
          <Textarea
            id="email-message"
            rows={5}
            placeholder="전달할 내용을 입력하세요"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            첨부파일 (선택, 최대 3개) — 이미지 또는 PDF/TXT/DOC/HWP 첨부 가능
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <label className="cursor-pointer">
                <Paperclip aria-hidden="true" />
                이미지 선택
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={addAttachments}
                />
              </label>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <label className="cursor-pointer">
                <FileText aria-hidden="true" />
                파일 선택
                <input
                  type="file"
                  accept=".pdf,.txt,.doc,.docx,.hwp,.hwpx"
                  multiple
                  className="sr-only"
                  onChange={addAttachments}
                />
              </label>
            </Button>
          </div>
          {attachments.length > 0 && (
            <ul className="space-y-1">
              {attachments.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span className="truncate">{file.name}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`${file.name} 첨부 취소`}
                    onClick={() => removeAttachment(index)}
                  >
                    <X aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {attachmentError && (
            <p role="alert" className="text-xs text-destructive">
              {attachmentError}
            </p>
          )}
        </div>
      </div>

      <DialogFooter className="items-end sm:justify-between">
        <p
          role={status.state === "error" ? "alert" : "status"}
          className={
            status.state === "error"
              ? "text-xs text-destructive"
              : "text-xs text-muted-foreground"
          }
        >
          {status.state === "sending" && "메일을 보내는 중입니다…"}
          {status.state === "sent" && "메일을 보냈습니다. 입력한 주소로 회신드리겠습니다."}
          {status.state === "error" && status.message}
          {status.state === "idle" && "회신받을 이메일과 내용을 입력해 주세요."}
        </p>
        <Button type="button" disabled={!canSend} onClick={sendMail}>
          {sending && <Loader2 aria-hidden="true" className="animate-spin" />}
          보내기
        </Button>
      </DialogFooter>
    </>
  );
}

export function EmailComposer() {
  const open = useUiStore((state) => state.emailComposerOpen);
  const setOpen = useUiStore((state) => state.setEmailComposerOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader className="flex-row items-start gap-3">
          <Mail aria-hidden="true" className="mt-1 size-7 shrink-0 text-foreground" />
          <div className="min-w-0 flex-1 space-y-1">
            <DialogTitle>메일 보내기</DialogTitle>
            <DialogDescription>
              작성한 내용은 gang@sanjunior.com으로 전송됩니다.
            </DialogDescription>
          </div>
        </DialogHeader>
        <EmailComposerForm />
      </DialogContent>
    </Dialog>
  );
}
