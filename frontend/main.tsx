// 메인 TSX
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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

function App() {
  const [page, setPage] = useState<Page>("home");
  const [authenticated, setAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    let accessToken: string | null;
    try {
      accessToken = sessionStorage.getItem("access_token");
    } catch {
      setSessionError("로그인 상태를 불러올 수 없습니다.");
      return;
    }

    if (!accessToken) return;
    setCheckingSession(true);

    async function restoreSession() {
      try {
        const response = await fetch("http://127.0.0.1:8080/session", {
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

    void restoreSession();
  }, []);

  async function handleLogin({
    email,
    password,
  }: {
    email: string;
    password: string;
  }) {
    setLoginError(null);
    setLoggingIn(true);

    try {
      const response = await fetch("http://127.0.0.1:8080/login", {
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

  if (page === "login") {
    return (
      <main className="flex min-h-svh w-full flex-col items-center justify-center gap-4 p-6 md:p-10">
        <div className="w-full max-w-sm">
          <Button
            variant="outline"
            className="mb-4"
            onClick={() => setPage("home")}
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
      </main>
    );
  }

  return (
    <main className="flex min-h-svh w-full flex-col px-4 py-6">
      <header className="flex w-full items-center gap-3 lg:ml-[14%] lg:mr-auto lg:w-[830px] lg:gap-6">
        <Button
          variant="ghost"
          size="icon"
          aria-label="홈으로 이동"
          onClick={() => setPage("home")}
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
        </Button>Sanjunior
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
          variant="outline"
          className="lg:ml-10"
          disabled={checkingSession}
          onClick={() => {
            if (authenticated) {
              handleLogout();
              return;
            }
            setLoginError(null);
            setSessionError(null);
            setPage("login");
          }}
        >
          {checkingSession
            ? "확인 중..."
            : authenticated
              ? "로그아웃"
              : "로그인"}
        </Button>
      </header>

      {sessionError && (
        <p
          role="alert"
          className="mt-2 text-sm text-destructive lg:ml-[14%] lg:w-[830px]"
        >
          {sessionError}
        </p>
      )}

      <div
        role="group"
        aria-label="메인 메뉴"
        className="mt-5 grid w-full grid-cols-3 overflow-hidden rounded-md border lg:ml-[19%] lg:mr-auto lg:w-[650px]"
      >
        {["One", "Two", "Three"].map((label, index) => (
          <div
            key={label}
            aria-current={index === 0 ? "page" : undefined}
            className={`border-r px-4 py-1 text-center text-sm last:border-r-0 ${index === 0 ? "bg-blue-300" : "bg-background"
              }`}
          >
            {label}
          </div>
        ))}
      </div>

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
                className={`min-h-60 border border-foreground/60 ${
                  card === 2
                    ? "flex items-center justify-center p-4 text-center"
                    : ""
                }`}
              >
                {card === 2 && (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <h4 className="m-0">
                      퀴즈 01. 타이타닉호에 탄 승객은 총 몇 명인가요?
                    </h4>
                    <button
                      type="button"
                      className="shrink-0 whitespace-nowrap border border-current bg-transparent px-2 py-1 text-sm text-inherit"
                    >
                      정답 확인
                    </button>
                  </div>
                )}
              </div>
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

