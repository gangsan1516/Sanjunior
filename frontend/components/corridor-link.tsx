"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HOME_PATH } from "@/lib/routes";
import { useUiStore } from "@/stores/ui-store";

// 방에서 나가 입구를 거치지 않고 홈의 복도로 바로 돌아갑니다.
export function CorridorLink() {
  const setReturnToCorridor = useUiStore((state) => state.setReturnToCorridor);
  return (
    <Button variant="outline" size="lg" asChild>
      <Link href={HOME_PATH} onClick={() => setReturnToCorridor(true)}>
        <ArrowLeft aria-hidden="true" /> 복도로 나가기
      </Link>
    </Button>
  );
}
