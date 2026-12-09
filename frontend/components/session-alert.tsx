"use client";

import { useAuthStore } from "@/stores/auth-store";

export function SessionAlert() {
  const sessionError = useAuthStore((state) => state.sessionError);
  if (!sessionError) return null;

  return (
    <p role="alert" className="mt-2 text-sm text-destructive lg:ml-[14%] lg:w-[830px]">
      {sessionError}
    </p>
  );
}
