"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { HOME_PATH } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const loginError = useAuthStore((state) => state.loginError);
  const loggingIn = useAuthStore((state) => state.loggingIn);

  async function handleLogin(credentials: { email: string; password: string }) {
    if (await login(credentials)) router.push(HOME_PATH);
  }

  return (
    <div className="flex flex-1 items-center justify-center py-6">
      <div className="w-full max-w-sm">
        {loggingIn ? (
          <Button variant="outline" className="mb-4" disabled>
            홈으로
          </Button>
        ) : (
          <Button variant="outline" className="mb-4" asChild>
            <Link href={HOME_PATH}>홈으로</Link>
          </Button>
        )}
        <LoginForm onLogin={handleLogin} error={loginError} loading={loggingIn} />
      </div>
    </div>
  );
}
