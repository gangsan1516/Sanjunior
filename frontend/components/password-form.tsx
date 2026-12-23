"use client";

import { useState, type FormEvent } from "react";
import { adminFetch } from "@/components/mail-manager";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const PASSWORD_MIN_LENGTH = 8;

export function PasswordForm({ onDone }: { onDone: () => void }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [changed, setChanged] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("새 비밀번호가 서로 다릅니다.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await adminFetch<{ changed: boolean }>("/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      setChanged(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "비밀번호를 바꾸지 못했습니다.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>비밀번호 변경</CardTitle>
        <CardDescription>
          {changed ? "다음 로그인부터 새 비밀번호를 사용해 주세요." : "메일로 받은 임시 비밀번호는 바로 바꿔 주세요."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {changed ? (
          <div className="grid gap-4">
            <p role="status" className="text-sm font-medium">비밀번호를 바꿨습니다.</p>
            <Button type="button" onClick={onDone}>돌아가기</Button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="current-password">현재 비밀번호</FieldLabel>
                <Input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="new-password">새 비밀번호</FieldLabel>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={PASSWORD_MIN_LENGTH}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                />
                <FieldDescription>{PASSWORD_MIN_LENGTH}자 이상으로 정해 주세요.</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="confirm-password">새 비밀번호 확인</FieldLabel>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                />
              </Field>
              {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
              <Field>
                <Button type="submit" disabled={saving}>{saving ? "바꾸는 중..." : "비밀번호 바꾸기"}</Button>
                <Button type="button" variant="outline" disabled={saving} onClick={onDone}>취소</Button>
              </Field>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
