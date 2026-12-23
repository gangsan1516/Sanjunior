"use client";

import { AtSign, Mail } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";

const socialLinkClassName =
  "flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

export function SiteFooter() {
  const setEmailComposerOpen = useUiStore((state) => state.setEmailComposerOpen);

  return (
    <footer className="mt-auto w-full border-t py-6">
      <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-xl font-bold">Sanjunior</p>
        <div className="flex flex-wrap gap-1">
          <a
            href="https://www.youtube.com/@S.anjunior"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="YouTube"
            className={socialLinkClassName}
          >
            <svg
              aria-hidden="true"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <rect x="3" y="6" width="18" height="12" rx="3" />
              <path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" />
            </svg>
          </a>
          <a
            href="https://www.instagram.com/san___junior/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className={socialLinkClassName}
          >
            <svg
              aria-hidden="true"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
            </svg>
          </a>
          <a
            href="https://www.threads.com/@san___junior"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Threads"
            className={socialLinkClassName}
          >
            <AtSign aria-hidden="true" className="size-5" />
          </a>
          <a
            href="https://x.com/san__junior"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="X"
            className={socialLinkClassName}
          >
            <svg
              aria-hidden="true"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path d="m5 4 14 16M19 4 5 20" />
            </svg>
          </a>
          <button
            type="button"
            aria-label="메일 작성"
            onClick={() => setEmailComposerOpen(true)}
            className={socialLinkClassName}
          >
            <Mail aria-hidden="true" className="size-5" />
          </button>
        </div>
        <p className="text-xs text-muted-foreground">© Sanjunior</p>
      </div>
    </footer>
  );
}
