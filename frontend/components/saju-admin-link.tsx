"use client";

import Link from "next/link";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_SAJU_PATH } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";

// 사주 화면에서 관리자에게만 사주 관리로 가는 링크를 보여 줍니다.
export function SajuAdminLink() {
  const isAdmin = useAuthStore((state) => state.authenticated && state.isAdmin);
  if (!isAdmin) return null;
  return (
    <Button variant="outline" size="sm" asChild>
      <Link href={ADMIN_SAJU_PATH}>
        <Settings aria-hidden="true" />
        사주 관리
      </Link>
    </Button>
  );
}
