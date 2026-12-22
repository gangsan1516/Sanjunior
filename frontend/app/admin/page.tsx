"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AgentRestaurant } from "@/components/agent-restaurant";
import { SessionAlert } from "@/components/session-alert";
import { LOGIN_PATH } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";

export default function AdminPage() {
  const router = useRouter();
  const authenticated = useAuthStore((state) => state.authenticated);
  const isAdmin = useAuthStore((state) => state.isAdmin);
  const checkingSession = useAuthStore((state) => state.checkingSession);
  const sessionError = useAuthStore((state) => state.sessionError);
  const needsLogin = !checkingSession && !authenticated && !sessionError;

  useEffect(() => {
    if (needsLogin) router.replace(LOGIN_PATH);
  }, [needsLogin, router]);

  return (
    <>
      <SessionAlert />
      <div className="flex min-h-[60vh] flex-1 items-center justify-center">
        {authenticated &&
          (isAdmin ? (
            <Suspense>
              <AgentRestaurant />
            </Suspense>
          ) : (
            <p role="alert">관리자만 볼 수 있는 페이지입니다.</p>
          ))}
      </div>
    </>
  );
}
