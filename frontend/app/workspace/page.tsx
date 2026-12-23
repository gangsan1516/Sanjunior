"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SessionAlert } from "@/components/session-alert";
import { TeamWorkspace } from "@/components/team-workspace";
import { LOGIN_PATH } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";

export default function WorkspacePage() {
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
        {authenticated && <TeamWorkspace isAdmin={isAdmin} />}
      </div>
    </>
  );
}
