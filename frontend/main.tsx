// 메인 TSX
import { useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { Chat } from "./Chat";

type LoginResponse = {
  approved: boolean;
  access_token?: string;
  user?: { id?: string; email?: string };
  detail?: string;
};

function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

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
        setAuthenticated(false);
        setLoginError(data.detail || "로그인에 실패했습니다.");
        return;
      }

      setAuthenticated(true);
    } catch {
      setAuthenticated(false);
      setLoginError("백엔드 서버에 연결할 수 없습니다.");
    } finally {
      setLoggingIn(false);
    }
  }

  function handleLogout() {
    setAuthenticated(false);
    setLoginError(null);
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-sm">
          <LoginForm
            onLogin={handleLogin}
            error={loginError}
            loading={loggingIn}
          />
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto flex h-dvh max-w-3xl flex-col px-4 py-4">
      <header className="mb-3 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">내비서</h1>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          로그아웃
        </Button>
      </header>
      <Chat />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
