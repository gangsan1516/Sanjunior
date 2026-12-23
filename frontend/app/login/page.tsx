"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminFetch } from "@/components/mail-manager";
import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { getApiBaseUrl } from "@/lib/api";
import { ADMIN_PATH, HOME_PATH, WORKSPACE_PATH } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  google_cancelled: "구글 로그인을 취소했습니다.",
  google_failed: "구글 로그인에 실패했습니다. 다시 시도해 주세요.",
};

/** 로그인한 뒤 보여 줄 화면입니다. 관리자는 관리자 화면, 팀원은 작업실, 그 외에는 홈입니다. */
async function landingPath(isAdmin: boolean): Promise<string> {
  if (isAdmin) return ADMIN_PATH;
  try {
    const { is_member } = await adminFetch<{ is_member: boolean }>("/auth/team/membership");
    return is_member ? WORKSPACE_PATH : HOME_PATH;
  } catch {
    // 팀원인지 확인하지 못해도 로그인은 성공이므로 홈으로 보냅니다.
    return HOME_PATH;
  }
}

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
      router.push(await landingPath(useAuthStore.getState().isAdmin));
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
