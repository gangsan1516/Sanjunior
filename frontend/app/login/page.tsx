"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { getApiBaseUrl } from "@/lib/api";
import { ADMIN_PATH, HOME_PATH } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  google_cancelled: "구글 로그인을 취소했습니다.",
  google_failed: "구글 로그인에 실패했습니다. 다시 시도해 주세요.",
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = use(searchParams);
  const googleError = error ? GOOGLE_ERROR_MESSAGES[error] : null;
  const apiBaseUrl = getApiBaseUrl();
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const loginError = useAuthStore((state) => state.loginError);
  const loggingIn = useAuthStore((state) => state.loggingIn);

  async function handleLogin(credentials: { email: string; password: string }) {
    if (await login(credentials)) {
      router.push(useAuthStore.getState().isAdmin ? ADMIN_PATH : HOME_PATH);
    }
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
        <LoginForm
          onLogin={handleLogin}
          googleLoginUrl={apiBaseUrl && `${apiBaseUrl}/auth/google/login`}
          error={loginError ?? googleError}
          loading={loggingIn}
        />
      </div>
    </div>
  );
}
