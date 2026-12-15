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
  Hexagon,
  Languages,
  Mail,
  Network,
  Orbit,
  PanelsTopLeft,
  Sparkles,
  Triangle,
} from "lucide-react";
import { useUiStore } from "@/stores/ui-store";

type ToolLink = { name: string; href: string; icon: ReactNode };

const socialLinkClassName =
  "flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

const learningTools: ToolLink[] = [
  {
    name: "Naebiseo",
    href: "https://naebiseo.com/",
    icon: <BookOpen aria-hidden="true" className="size-5 text-foreground" />,
  },
];

const devTools: ToolLink[] = [
  {
    name: "GitHub",
    href: "https://github.com/",
    icon: <Code2 aria-hidden="true" className="size-5 text-slate-800 dark:text-slate-200" />,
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
    icon: <Network aria-hidden="true" className="size-5 text-slate-700 dark:text-slate-300" />,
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
        className="flex size-5 items-center justify-center rounded-full bg-black text-[10px] font-bold text-white"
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
    icon: <span aria-hidden="true" className="text-base leading-none">🤗</span>,
  },
  {
    name: "Higgsfield",
    href: "https://higgsfield.ai/",
    icon: (
      <span
        aria-hidden="true"
        className="flex size-5 items-center justify-center rounded bg-lime-400 text-xs font-bold text-black"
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

const footerColumns = [
  { id: "learning", title: "학습", tools: learningTools },
  { id: "dev-tools", title: "개발 도구", tools: devTools },
  { id: "ai-tools", title: "AI 도구", tools: aiTools },
];

function FooterColumn({ id, title, tools }: { id: string; title: string; tools: ToolLink[] }) {
  return (
    <nav aria-labelledby={`footer-${id}-heading`}>
      <h2 id={`footer-${id}-heading`} className="text-sm font-semibold">
        {title}
      </h2>
      <ul className="mt-3 space-y-1">
        {tools.map((tool) => (
          <li key={tool.name}>
            <a
              href={tool.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-8 items-center gap-2.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="flex size-5 shrink-0 items-center justify-center">
                {tool.icon}
              </span>
              {tool.name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  const setEmailComposerOpen = useUiStore((state) => state.setEmailComposerOpen);

  return (
    <footer className="mt-auto w-full border-t pt-12 pb-6">
      <div className="mx-auto grid w-full max-w-[1180px] gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_repeat(3,1fr)]">
        <div>
          <p className="text-xl font-bold">Sanjunior</p>
          <div className="mt-6 flex flex-wrap gap-1">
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
          <p className="mt-6 text-xs text-muted-foreground">© Sanjunior</p>
        </div>
        {footerColumns.map((column) => (
          <FooterColumn key={column.id} {...column} />
        ))}
      </div>
    </footer>
  );
}
