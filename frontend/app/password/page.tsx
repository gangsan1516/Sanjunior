"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PasswordForm } from "@/components/password-form";
import { SessionAlert } from "@/components/session-alert";
import { LOGIN_PATH, WORKSPACE_PATH } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";

export default function PasswordPage() {
  const router = useRouter();
  const authenticated = useAuthStore((state) => state.authenticated);
  const checkingSession = useAuthStore((state) => state.checkingSession);
  const sessionError = useAuthStore((state) => state.sessionError);
  const needsLogin = !checkingSession && !authenticated && !sessionError;

  useEffect(() => {
    if (needsLogin) router.replace(LOGIN_PATH);
  }, [needsLogin, router]);

  return (
    <>
      <SessionAlert />
      <div className="flex flex-1 items-center justify-center py-6">
        {authenticated && <PasswordForm onDone={() => router.push(WORKSPACE_PATH)} />}
      </div>
    </>
  );
}
