"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  BookOpen,
  Bot,
  Cctv,
  Cloud,
  Code2,
  Container,
  Database,
  Globe,
  Hexagon,
  Languages,
  FlaskConical,
  Menu,
  MoonStar,
  Network,
  Orbit,
  PanelsTopLeft,
  Sparkles,
  Triangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CCTV_PATH, SAJU_PATH, TITANIC_PATH } from "@/lib/routes";

type ToolLink = { name: string; href: string; icon: ReactNode };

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

const toolGroups = [
  { id: "learning", title: "학습", tools: learningTools },
  { id: "dev-tools", title: "개발 도구", tools: devTools },
  { id: "ai-tools", title: "AI 도구", tools: aiTools },
];

const roomLinks: ToolLink[] = [
  {
    name: "타이타닉",
    href: TITANIC_PATH,
    icon: <FlaskConical aria-hidden="true" className="size-5 text-primary" />,
  },
  {
    name: "사주풀이",
    href: SAJU_PATH,
    icon: <MoonStar aria-hidden="true" className="size-5 text-primary" />,
  },
  {
    name: "CCTV",
    href: CCTV_PATH,
    icon: <Cctv aria-hidden="true" className="size-5 text-primary" />,
  },
];

const linkClassName =
  "flex h-9 items-center gap-2 rounded-md px-1 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

export function ToolsMenu() {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label="메뉴 열기">
          <Menu aria-hidden="true" className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-h-(--radix-popover-content-available-height) w-72 gap-4 overflow-y-auto border p-4"
      >
        <nav aria-labelledby="tools-rooms-heading" className="border-b pb-3">
          <h2 id="tools-rooms-heading" className="text-sm text-primary">
            프라이빗 룸
          </h2>
          <ul className="mt-1.5">
            {roomLinks.map((room) => (
              <li key={room.name}>
                <Link href={room.href} onClick={() => setOpen(false)} className={linkClassName}>
                  <span className="flex size-5 shrink-0 items-center justify-center">{room.icon}</span>
                  {room.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {toolGroups.map((group) => (
          <nav key={group.id} aria-labelledby={`tools-${group.id}-heading`}>
            <h2 id={`tools-${group.id}-heading`} className="text-sm text-primary">
              {group.title}
            </h2>
            <ul className="mt-1.5 grid grid-cols-2 gap-x-2">
              {group.tools.map((tool) => (
                <li key={tool.name}>
                  <a
                    href={tool.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClassName}
                  >
                    <span className="flex size-5 shrink-0 items-center justify-center">{tool.icon}</span>
                    {tool.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </PopoverContent>
    </Popover>
  );
}
