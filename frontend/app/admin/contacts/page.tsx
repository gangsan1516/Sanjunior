"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookUser, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminFetch } from "@/components/mail-manager";
import { SessionAlert } from "@/components/session-alert";
import { LOGIN_PATH } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";

type ContactItem = {
  user_id: string;
  name: string;
  email: string;
  team: string;
  role: string;
};

type ContactList = {
  total: number;
  items: ContactItem[];
};

function ContactTable() {
  const [result, setResult] = useState<ContactList | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminFetch<ContactList>("/auth/mail/contacts")
      .then((response) => {
        if (active) setResult(response);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "주소록을 불러오지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return <p role="alert" className="px-5 py-8 text-center text-sm text-destructive">{error}</p>;
  }
  if (!result) {
    return (
      <p role="status" className="flex items-center justify-center gap-2 px-5 py-8 text-sm text-muted-foreground">
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        주소록을 불러오는 중입니다…
      </p>
    );
  }
  if (result.items.length === 0) {
    return <p className="px-5 py-8 text-center text-sm text-muted-foreground">등록된 회원이 없습니다.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <p className="px-5 pt-4 text-xs text-muted-foreground">등록된 회원 {result.total}명</p>
      <table className="mt-2 w-full text-sm">
        <thead className="border-y bg-muted/40 text-left text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="px-5 py-2 font-medium">이름</th>
            <th scope="col" className="px-5 py-2 font-medium">이메일</th>
            <th scope="col" className="px-5 py-2 font-medium">팀</th>
            <th scope="col" className="px-5 py-2 font-medium">역할</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {result.items.map((item) => (
            <tr key={item.user_id}>
              <td className="px-5 py-2 font-medium">
                <Link
                  href={`/admin?to=${encodeURIComponent(item.email)}`}
                  className="text-emerald-700 underline-offset-2 hover:underline"
                  aria-label={`${item.name}에게 메일 쓰기`}
                >
                  {item.name}
                </Link>
              </td>
              <td className="px-5 py-2">{item.email}</td>
              <td className="px-5 py-2">{item.team}</td>
              <td className="px-5 py-2">{item.role}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ContactsPage() {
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
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        {authenticated &&
          (isAdmin ? (
            <section aria-label="주소록" className="overflow-hidden rounded-2xl border bg-background shadow-sm">
              <div className="flex items-center gap-2 border-b px-5 py-3">
                <h1 className="flex items-center gap-2 text-base font-bold">
                  <BookUser aria-hidden="true" className="size-4 text-emerald-600" />
                  주소록 관리
                </h1>
                <Button asChild size="sm" variant="outline" className="ml-auto">
                  <Link href="/admin">
                    <ArrowLeft aria-hidden="true" />
                    돌아가기
                  </Link>
                </Button>
              </div>
              <ContactTable />
            </section>
          ) : (
            <p role="alert">관리자만 볼 수 있는 페이지입니다.</p>
          ))}
      </div>
    </>
  );
}
