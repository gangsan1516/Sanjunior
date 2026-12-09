"use client";

import type { ReactNode } from "react";
import {
  AtSign,
  BookOpen,
  Bot,
  Cloud,
  Code2,
  Container,
  Database,
  Globe,
  GraduationCap,
  Hexagon,
  Home,
  Languages,
  Mail,
  Network,
  Orbit,
  PanelsTopLeft,
  Sparkles,
  Triangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

type ToolLink = { name: string; href: string; icon: ReactNode };

const socialLinkClassName =
  "flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

const aiTools: ToolLink[] = [
  {
    name: "ChatGPT",
    href: "https://chatgpt.com/",
    icon: <Bot aria-hidden="true" className="size-5 text-foreground" />,
  },
  {
    name: "Claude",
    href: "https://claude.ai/",
    icon: <Sparkles aria-hidden="true" className="size-5 text-orange-500" />,
  },
  {
    name: "Gemini",
    href: "https://gemini.google.com/",
    icon: <Sparkles aria-hidden="true" className="size-5 text-blue-500" />,
  },
  {
    name: "Grok",
    href: "https://grok.com/",
    icon: <Orbit aria-hidden="true" className="size-5 text-foreground" />,
  },
  {
    name: "Hugging Face",
    href: "https://huggingface.co/",
    icon: <span aria-hidden="true" className="text-lg leading-none">🤗</span>,
  },
  {
    name: "Higgsfield",
    href: "https://higgsfield.ai/",
    icon: (
      <span
        aria-hidden="true"
        className="flex size-6 items-center justify-center rounded bg-lime-400 font-bold text-black"
      >
        ∿
      </span>
    ),
  },
  {
    name: "Ollama",
    href: "https://ollama.com/",
    icon: <Bot aria-hidden="true" className="size-5 text-emerald-700" />,
  },
];

const devTools: ToolLink[] = [
  {
    name: "GitHub",
    href: "https://github.com/",
    icon: <Code2 aria-hidden="true" className="size-5 text-slate-800" />,
  },
  {
    name: "Cloudflare",
    href: "https://www.cloudflare.com/",
    icon: <Cloud aria-hidden="true" className="size-5 text-orange-500" />,
  },
  {
    name: "Vercel",
    href: "https://vercel.com/",
    icon: (
      <Triangle aria-hidden="true" className="size-5 fill-current text-foreground" />
    ),
  },
  {
    name: "Neon",
    href: "https://neon.tech/",
    icon: <PanelsTopLeft aria-hidden="true" className="size-5 text-emerald-500" />,
  },
  {
    name: "Docker",
    href: "https://www.docker.com/",
    icon: <Container aria-hidden="true" className="size-5 text-sky-500" />,
  },
  {
    name: "Kubernetes",
    href: "https://kubernetes.io/",
    icon: <Hexagon aria-hidden="true" className="size-5 text-blue-600" />,
  },
  {
    name: "AWS",
    href: "https://aws.amazon.com/",
    icon: <Network aria-hidden="true" className="size-5 text-slate-700" />,
  },
  {
    name: "Supabase",
    href: "https://supabase.com/",
    icon: <Database aria-hidden="true" className="size-5 text-emerald-600" />,
  },
  {
    name: "Langcook",
    href: "https://langcook.com/",
    icon: <Languages aria-hidden="true" className="size-5 text-blue-600" />,
  },
  {
    name: "Next.js",
    href: "https://nextjs.org/",
    icon: (
      <span
        aria-hidden="true"
        className="flex size-6 items-center justify-center rounded-full bg-black text-xs font-bold text-white"
      >
        N
      </span>
    ),
  },
  {
    name: "sanjunior.com",
    href: "https://sanjunior.com/",
    icon: <Globe aria-hidden="true" className="size-5 text-indigo-600" />,
  },
];

function ToolPanel({ id, title, tools }: { id: string; title: string; tools: ToolLink[] }) {
  return (
    <div
      id={`${id}-panel`}
      aria-labelledby={`${id}-heading`}
      className="fixed left-16 top-24 z-50 max-h-[calc(100dvh-6rem)] w-56 overflow-y-auto rounded-xl border bg-background p-3 shadow-lg"
    >
      <h2
        id={`${id}-heading`}
        className="px-2 pb-2 text-xs font-semibold text-muted-foreground"
      >
        {title}
      </h2>
      <nav className="space-y-1">
        {tools.map((tool) => (
          <a
            key={tool.name}
            href={tool.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-9 items-center gap-3 rounded-lg px-2 text-sm text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span className="flex size-6 shrink-0 items-center justify-center">
              {tool.icon}
            </span>
            {tool.name}
          </a>
        ))}
      </nav>
    </div>
  );
}

export function RemoteSidebar() {
  const openPanel = useUiStore((state) => state.openPanel);
  const togglePanel = useUiStore((state) => state.togglePanel);
  const setEmailComposerOpen = useUiStore((state) => state.setEmailComposerOpen);

  return (
    <>
      <aside
        aria-label="리모컨"
        className="fixed bottom-3 left-2 top-3 z-50 flex w-14 flex-col items-center rounded-2xl border bg-background py-2 shadow-sm"
      >
        <div className="flex flex-col items-center gap-0.5">
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"
          >
            <Home className="size-5" />
          </span>
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center text-muted-foreground"
          >
            <GraduationCap className="size-5" />
          </span>
          <button
            type="button"
            aria-label="AI 도구"
            aria-expanded={openPanel === "ai"}
            aria-controls="ai-tools-panel"
            onClick={() => togglePanel("ai")}
            className={cn(socialLinkClassName, openPanel === "ai" && "bg-muted text-foreground")}
          >
            <Bot aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            aria-label="개발 도구"
            aria-expanded={openPanel === "dev"}
            aria-controls="dev-tools-panel"
            onClick={() => togglePanel("dev")}
            className={cn(socialLinkClassName, openPanel === "dev" && "bg-muted text-foreground")}
          >
            <Code2 className="size-5" />
          </button>
          <a
            href="https://naebiseo.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Naebiseo 바로가기"
            className={socialLinkClassName}
          >
            <BookOpen aria-hidden="true" className="size-5" />
          </a>
        </div>
        <div className="mt-auto flex flex-col items-center gap-0.5">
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
      </aside>
      {openPanel === "ai" && <ToolPanel id="ai-tools" title="AI 도구" tools={aiTools} />}
      {openPanel === "dev" && <ToolPanel id="dev-tools" title="개발 도구" tools={devTools} />}
    </>
  );
}
