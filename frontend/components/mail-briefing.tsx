"use client";

import { JARVIS_STYLE, JarvisCore } from "@/components/jarvis";
import { MailManager, type InboxPage } from "@/components/mail-manager";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** 자비스가 말하는 문의 메일 보고입니다. */
function speechOf(inbox: InboxPage | null, newCount: number, failed: boolean): string {
  if (!inbox) return failed ? "문의 메일을 확인하지 못했습니다." : "문의 메일을 확인하고 있습니다.";
  const [latest] = inbox.items;
  if (!latest) return "아직 받은 문의 메일이 없습니다.";
  const count = newCount > 0 ? `새 문의 메일이 ${newCount}건 있습니다.` : "새로 온 문의 메일은 없습니다.";
  const sender = latest.reply_email ? `${latest.reply_email}에서 온 ` : "";
  return `${count} 지금까지 받은 문의는 모두 ${inbox.total}건이고, 가장 최근 문의는 ${sender}“${latest.subject}”입니다.`;
}

/** 메일 담당을 누르면 나오는 자비스 창입니다. 문의 메일만 보고하고, 메일 관리도 여기서 합니다. */
export function MailBriefing({
  inbox,
  newCount,
  failed,
  initialTo,
  onClose,
}: {
  inbox: InboxPage | null;
  newCount: number;
  failed: boolean;
  initialTo: string;
  onClose: () => void;
}) {
  const speech = speechOf(inbox, newCount, failed);
  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
      {/* 쓰던 메일이 사라지지 않도록 창 밖을 눌러도 닫지 않습니다. */}
      <DialogContent
        className="jarvis dark max-h-[88vh] grid-rows-[auto_minmax(0,1fr)] sm:max-w-3xl"
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className="flex-row items-center gap-4 pr-8 text-left">
          <style>{JARVIS_STYLE}</style>
          <JarvisCore />
          <div className="grid min-w-0 gap-1.5">
            <DialogTitle className="tracking-widest text-cyan-300">자비스의 메일 보고</DialogTitle>
            <p role="status" className="text-base leading-relaxed font-medium break-words">
              <span key={speech} className="jarvis-speech block">{`대표님, ${speech}`}</span>
            </p>
            <DialogDescription className="text-xs">홈페이지 문의로 받은 메일입니다. 관리자만 볼 수 있습니다.</DialogDescription>
          </div>
        </DialogHeader>
        <div className="overflow-y-auto">
          <MailManager initialTo={initialTo} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
