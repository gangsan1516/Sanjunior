// 메인 TSX
import { useEffect, useState, type ChangeEvent } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { LoginForm } from "@/components/login-form";
import { SajuDashboard } from "@/components/saju-dashboard";
import { TitanicSurvivalDashboard } from "@/components/titanic-survival-dashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiBaseUrl } from "@/lib/api";
import {
  AtSign,
  BookOpen,
  Bot,
  Cloud,
  Code2,
  Container,
  Copy,
  Database,
  FileText,
  GraduationCap,
  Hexagon,
  Home,
  Languages,
  Mail,
  Moon,
  Network,
  Orbit,
  PanelsTopLeft,
  Paperclip,
  Sparkles,
  Sun,
  Triangle,
  X,
} from "lucide-react";

type LoginResponse = {
  approved: boolean;
  access_token?: string;
  user?: { id?: string; email?: string };
  detail?: string;
};

type SessionResponse = {
  approved: boolean;
  user?: { id?: string; email?: string };
};

type Page = "home" | "login";

const TITANIC_PATH = "/타이타닉";
const SAJU_PATH = "/사주풀이";
const CONTACT_EMAIL = "rkdtks000@gmail.com";

function EmailComposer({ onClose }: { onClose: () => void }) {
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
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="email-composer-title"
        className="max-h-[calc(100dvh-2rem)] w-full max-w-[600px] overflow-y-auto rounded-xl border bg-background p-6 shadow-xl"
      >
        <header className="flex items-start gap-3">
          <Mail aria-hidden="true" className="mt-1 size-7 shrink-0 text-foreground" />
          <div className="min-w-0 flex-1">
            <h2 id="email-composer-title" className="text-lg font-semibold">
              메일 보내기
            </h2>
            <p className="text-sm text-muted-foreground">
              작성한 내용은 화면에만 표시되며 실제 메일은 전송되지 않습니다.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="메일 창 닫기"
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </Button>
        </header>

        <div className="mt-5 rounded-xl border p-4">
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

        <div className="mt-5 space-y-4">
          <div className="space-y-2">
            <label htmlFor="reply-email" className="text-xs text-muted-foreground">
              회신받을 이메일
            </label>
            <Input
              id="reply-email"
              type="email"
              placeholder="you@example.com"
              value={replyEmail}
              onChange={(event) => setReplyEmail(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="email-message" className="text-xs text-muted-foreground">
              내용
            </label>
            <textarea
              id="email-message"
              rows={5}
              placeholder="전달할 내용을 입력하세요"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              첨부파일 (선택, 최대 3개) — 이미지 또는 PDF/TXT/DOC/HWP 첨부 가능
            </p>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm hover:bg-muted">
                <Paperclip aria-hidden="true" className="size-4" />
                이미지 선택
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={addAttachments}
                />
              </label>
              <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm hover:bg-muted">
                <FileText aria-hidden="true" className="size-4" />
                파일 선택
                <input
                  type="file"
                  accept=".pdf,.txt,.doc,.docx,.hwp,.hwpx"
                  multiple
                  className="sr-only"
                  onChange={addAttachments}
                />
              </label>
            </div>
            {attachments.length > 0 && (
              <ul className="space-y-1">
                {attachments.map((file, index) => (
                  <li
                    key={`${file.name}-${index}`}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="truncate">{file.name}</span>
                    <button
                      type="button"
                      aria-label={`${file.name} 첨부 취소`}
                      onClick={() => removeAttachment(index)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X aria-hidden="true" className="size-4" />
                    </button>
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

        <footer className="mt-5 flex items-end justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            현재 메일 발송 기능은 연결되지 않았습니다.
          </p>
          <Button type="button" disabled>
            보내기
          </Button>
        </footer>
      </section>
    </div>
  );
}

function EmptyRemote() {
  const [aiToolsOpen, setAiToolsOpen] = useState(false);
  const [devToolsOpen, setDevToolsOpen] = useState(false);
  const [emailComposerOpen, setEmailComposerOpen] = useState(false);
  const socialLinkClassName =
    "flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";
  const aiTools = [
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
  const devTools = [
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
        <Triangle
          aria-hidden="true"
          className="size-5 fill-current text-foreground"
        />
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
  ];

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
            aria-expanded={aiToolsOpen}
            aria-controls="ai-tools-panel"
            onClick={() => {
              setDevToolsOpen(false);
              setAiToolsOpen((open) => !open);
            }}
            className={`${socialLinkClassName} ${aiToolsOpen ? "bg-muted text-foreground" : ""}`}
          >
            <Bot aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            aria-label="개발 도구"
            aria-expanded={devToolsOpen}
            aria-controls="dev-tools-panel"
            onClick={() => {
              setAiToolsOpen(false);
              setDevToolsOpen((open) => !open);
            }}
            className={`${socialLinkClassName} ${devToolsOpen ? "bg-muted text-foreground" : ""}`}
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
              <circle
                cx="17.5"
                cy="6.5"
                r="0.75"
                fill="currentColor"
                stroke="none"
              />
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
      {aiToolsOpen && (
        <div
          id="ai-tools-panel"
          aria-labelledby="ai-tools-heading"
          className="fixed left-16 top-24 z-50 max-h-[calc(100dvh-6rem)] w-56 overflow-y-auto rounded-xl border bg-background p-3 shadow-lg"
        >
          <h2
            id="ai-tools-heading"
            className="px-2 pb-2 text-xs font-semibold text-muted-foreground"
          >
            AI 도구
          </h2>
          <nav className="space-y-1">
            {aiTools.map((tool) => (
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
      )}
      {devToolsOpen && (
        <div
          id="dev-tools-panel"
          aria-labelledby="dev-tools-heading"
          className="fixed left-16 top-24 z-50 max-h-[calc(100dvh-6rem)] w-56 overflow-y-auto rounded-xl border bg-background p-3 shadow-lg"
        >
          <h2
            id="dev-tools-heading"
            className="px-2 pb-2 text-xs font-semibold text-muted-foreground"
          >
            개발 도구
          </h2>
          <nav className="space-y-1">
            {devTools.map((tool) => (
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
      )}
      {emailComposerOpen && (
        <EmailComposer onClose={() => setEmailComposerOpen(false)} />
      )}
    </>
  );
}

type AppNavigationProps = {
  authenticated: boolean;
  checkingSession: boolean;
  currentPath: string;
  isDarkMode: boolean;
  onHome: () => void;
  onLogin: () => void;
  onLogout: () => void;
  onTitanic: () => void;
  onTwo: () => void;
  onToggleTheme: () => void;
};

function AppNavigation({
  authenticated,
  checkingSession,
  currentPath,
  isDarkMode,
  onHome,
  onLogin,
  onLogout,
  onTitanic,
  onTwo,
  onToggleTheme,
}: AppNavigationProps) {
  return (
    <>
      <header className="flex w-full items-center gap-3 lg:ml-[14%] lg:mr-auto lg:w-[830px] lg:gap-6">
        <Button
          variant="ghost"
          size="icon"
          aria-label="홈으로 이동"
          onClick={onHome}
        >
          <svg
            aria-hidden="true"
            className="size-6"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8" />
          </svg>
        </Button>
        <span>Sanjunior</span>
        <div className="relative min-w-0 flex-1">
          <svg
            aria-hidden="true"
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <Input
            aria-label="검색"
            placeholder="search"
            className="pl-9"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={isDarkMode ? "라이트 모드로 전환" : "다크 모드로 전환"}
          aria-pressed={isDarkMode}
          onClick={onToggleTheme}
        >
          {isDarkMode ? (
            <Sun aria-hidden="true" className="size-4" />
          ) : (
            <Moon aria-hidden="true" className="size-4" />
          )}
        </Button>
        <Button
          variant="outline"
          className="lg:ml-10"
          disabled={checkingSession}
          onClick={authenticated ? onLogout : onLogin}
        >
          {checkingSession
            ? "확인 중..."
            : authenticated
              ? "로그아웃"
              : "로그인"}
        </Button>
      </header>
      <div
        role="group"
        aria-label="메인 메뉴"
        className="mt-5 grid w-full grid-cols-5 overflow-hidden rounded-md border lg:ml-[19%] lg:mr-auto lg:w-[650px]"
      >
        {["One", "Two", "Three", "Four", "Five"].map((label, index) => {
          const className =
            "border-r bg-background px-4 py-1 text-center text-sm last:border-r-0";

          if (index === 0) {
            return (
              <button
                key={label}
                type="button"
                aria-current={currentPath === TITANIC_PATH ? "page" : undefined}
                onClick={onTitanic}
                className={`flex w-full flex-col items-center ${className} focus-visible:outline-2 focus-visible:outline-ring`}
              >
                <img
                  src="/ship-icon.png"
                  alt=""
                  className="mx-auto h-5 w-8 object-contain dark:invert"
                />
                <span className="text-[10px] leading-3">타이타닉</span>
              </button>
            );
          }

          if (index === 1) {
            return (
              <button
                key={label}
                type="button"
                aria-current={currentPath === SAJU_PATH ? "page" : undefined}
                onClick={onTwo}
                className={`flex w-full flex-col items-center ${className} focus-visible:outline-2 focus-visible:outline-ring`}
              >
                <img
                  src="/tiger-icon.png"
                  alt=""
                  className="mx-auto h-5 w-8 object-contain dark:invert"
                />
                <span className="text-[10px] leading-3">사주풀이</span>
              </button>
            );
          }

          return (
            <div key={label} className={className}>
              {label}
            </div>
          );
        })}
      </div>
    </>
  );
}

function TitanicHero() {
  return (
    <section
      aria-label="타이타닉 영화 포스터"
      className="relative min-h-[420px] overflow-hidden rounded-2xl border bg-black shadow-xl"
    >
      <img
        src="/titanic-poster.png"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/10 to-black/50"
      />
      <img
        src="/titanic-poster.png"
        alt="타이타닉 영화 포스터"
        className="relative mx-auto h-full max-h-[760px] w-auto max-w-[90%] object-contain drop-shadow-2xl"
      />
    </section>
  );
}

function App() {
  const [page, setPage] = useState<Page>("home");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [currentPath, setCurrentPath] = useState(() =>
    decodeURIComponent(window.location.pathname)
  );
  const [authenticated, setAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    function syncPath() {
      setCurrentPath(decodeURIComponent(window.location.pathname));
    }

    window.addEventListener("popstate", syncPath);
    return () => window.removeEventListener("popstate", syncPath);
  }, []);

  useEffect(() => {
    let accessToken: string | null;
    try {
      accessToken = sessionStorage.getItem("access_token");
    } catch {
      setSessionError("로그인 상태를 불러올 수 없습니다.");
      return;
    }

    if (!accessToken) return;
    const apiBaseUrl = getApiBaseUrl();
    if (!apiBaseUrl) {
      setSessionError("백엔드 서버 주소(VITE_API_BASE_URL)가 설정되지 않았습니다.");
      return;
    }
    setCheckingSession(true);

    async function restoreSession(baseUrl: string) {
      try {
        const response = await fetch(`${baseUrl}/session`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (response.status === 401) {
          sessionStorage.removeItem("access_token");
          setSessionError("로그인 상태가 만료되었습니다. 다시 로그인해 주세요.");
          return;
        }
        if (!response.ok) throw new Error("세션 확인 실패");

        const data: SessionResponse = await response.json();
        if (!data.approved || !data.user?.id) {
          sessionStorage.removeItem("access_token");
          setSessionError("로그인 상태를 확인할 수 없습니다. 다시 로그인해 주세요.");
          return;
        }

        setAuthenticated(true);
      } catch {
        setSessionError("로그인 상태를 확인할 수 없습니다. 다시 로그인해 주세요.");
      } finally {
        setCheckingSession(false);
      }
    }

    void restoreSession(apiBaseUrl);
  }, []);

  async function handleLogin({
    email,
    password,
  }: {
    email: string;
    password: string;
  }) {
    setLoginError(null);
    const apiBaseUrl = getApiBaseUrl();
    if (!apiBaseUrl) {
      setLoginError("백엔드 서버 주소(VITE_API_BASE_URL)가 설정되지 않았습니다.");
      return;
    }
    setLoggingIn(true);

    try {
      const response = await fetch(`${apiBaseUrl}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data: LoginResponse = await response.json().catch(() => ({
        approved: false,
      }));

      if (!response.ok || !data.approved || !data.access_token || !data.user) {
        setLoginError(data.detail || "로그인에 실패했습니다.");
        return;
      }

      try {
        sessionStorage.setItem("access_token", data.access_token);
      } catch {
        setLoginError("로그인 상태를 저장할 수 없습니다.");
        return;
      }

      setAuthenticated(true);
      setSessionError(null);
      setPage("home");
    } catch {
      setLoginError("백엔드 서버에 연결할 수 없습니다.");
    } finally {
      setLoggingIn(false);
    }
  }

  function handleLogout() {
    try {
      sessionStorage.removeItem("access_token");
    } catch {
      setSessionError("로그아웃 상태를 저장할 수 없습니다.");
      return;
    }
    setAuthenticated(false);
    setLoginError(null);
    setSessionError(null);
    setPage("home");
  }

  function handleHomeNavigation() {
    if (currentPath === TITANIC_PATH || currentPath === SAJU_PATH) {
      window.history.pushState(null, "", "/");
      setCurrentPath("/");
    }
    setPage("home");
  }

  function handleLoginNavigation() {
    setLoginError(null);
    setSessionError(null);
    setPage("login");
  }

  function handleTitanicNavigation() {
    window.history.pushState(null, "", TITANIC_PATH);
    setCurrentPath(TITANIC_PATH);
  }

  function handleTwoNavigation() {
    window.history.pushState(null, "", SAJU_PATH);
    setCurrentPath(SAJU_PATH);
  }

  function handleToggleTheme() {
    setIsDarkMode((current) => !current);
  }

  const navigation = (
    <AppNavigation
      authenticated={authenticated}
      checkingSession={checkingSession}
      currentPath={currentPath}
      isDarkMode={isDarkMode}
      onHome={handleHomeNavigation}
      onLogin={handleLoginNavigation}
      onLogout={handleLogout}
      onTitanic={handleTitanicNavigation}
      onTwo={handleTwoNavigation}
      onToggleTheme={handleToggleTheme}
    />
  );

  if (currentPath === SAJU_PATH) {
    return (
      <main className="flex min-h-svh w-full flex-col bg-background pl-20 pr-4 py-6">
        <EmptyRemote />
        {navigation}
        <div className="mx-auto mt-6 w-full max-w-[720px]">
          <SajuDashboard />
        </div>
      </main>
    );
  }

  if (currentPath === TITANIC_PATH) {
    return (
      <main className="flex min-h-svh w-full flex-col bg-background pl-20 pr-4 py-6">
        <EmptyRemote />
        {navigation}
        <div className="mx-auto mt-6 grid w-full max-w-[1180px] items-stretch gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <TitanicHero />
          <TitanicSurvivalDashboard />
        </div>
      </main>
    );
  }

  if (page === "login") {
    return (
      <main className="flex min-h-svh w-full flex-col pl-20 pr-6 py-6 md:pr-10">
        <EmptyRemote />
        {navigation}
        <div className="flex flex-1 items-center justify-center py-6">
          <div className="w-full max-w-sm">
            <Button
              variant="outline"
              className="mb-4"
              onClick={handleHomeNavigation}
              disabled={loggingIn}
            >
              홈으로
            </Button>
            <LoginForm
              onLogin={handleLogin}
              error={loginError}
              loading={loggingIn}
            />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-svh w-full flex-col pl-20 pr-4 py-6">
      <EmptyRemote />
      {navigation}

      {sessionError && (
        <p
          role="alert"
          className="mt-2 text-sm text-destructive lg:ml-[14%] lg:w-[830px]"
        >
          {sessionError}
        </p>
      )}

      <section className="mt-10 grid gap-8 lg:ml-[19%] lg:mr-4 lg:grid-cols-[minmax(0,1fr)_180px] lg:gap-10">
        <div>
          <div className="space-y-1.5">
            {[1, 2].map((banner) => (
              <div
                key={banner}
                role="img"
                aria-label={`배너 이미지 ${banner}`}
                className="aspect-[8/1] min-h-16 overflow-hidden border border-foreground/60"
              >
                <svg
                  aria-hidden="true"
                  className="h-full w-full stroke-foreground/60"
                  preserveAspectRatio="none"
                  viewBox="0 0 100 20"
                >
                  <path
                    d="M0 0 100 20M100 0 0 20"
                    fill="none"
                    strokeWidth="0.2"
                  />
                </svg>
              </div>
            ))}
          </div>

          <div className="mt-6 grid min-h-60 grid-cols-1 gap-1 sm:grid-cols-3">
            {[1, 2, 3].map((card) => (
              <div
                key={card}
                className="min-h-60 border border-foreground/60"
              />
            ))}
          </div>
        </div>

        <aside
          aria-label="사이드 콘텐츠"
          className="aspect-[7/6] border border-foreground/60 lg:mt-20"
        />
      </section>

      <footer
        aria-label="페이지 하단"
        className="mt-auto min-h-[72px] border border-foreground/60"
      />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);

