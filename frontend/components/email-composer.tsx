"use client";

import { useState, type ChangeEvent } from "react";
import { Copy, FileText, Mail, Paperclip, X } from "lucide-react";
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
import { useUiStore } from "@/stores/ui-store";

const CONTACT_EMAIL = "rkdtks000@gmail.com";

function EmailComposerForm() {
  const [replyEmail, setReplyEmail] = useState("");
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);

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
          메일 주소를 복사해 본인 메일함에서 직접 발송할 수 있습니다.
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
        <p className="text-xs text-muted-foreground">
          현재 메일 발송 기능은 연결되지 않았습니다.
        </p>
        <Button type="button" disabled>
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
              작성한 내용은 화면에만 표시되며 실제 메일은 전송되지 않습니다.
            </DialogDescription>
          </div>
        </DialogHeader>
        <EmailComposerForm />
      </DialogContent>
    </Dialog>
  );
}
