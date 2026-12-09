"use client";

import { useEffect, type ReactNode } from "react";
import { AppNavigation } from "@/components/app-navigation";
import { EmailComposer } from "@/components/email-composer";
import { RemoteSidebar } from "@/components/remote-sidebar";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";

export function AppShell({ children }: { children: ReactNode }) {
  const isDarkMode = useUiStore((state) => state.isDarkMode);
  const restoreSession = useAuthStore((state) => state.restoreSession);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  return (
    <main className="flex min-h-svh w-full flex-col bg-background py-6 pl-20 pr-4">
      <RemoteSidebar />
      <EmailComposer />
      <AppNavigation />
      {children}
    </main>
  );
}
