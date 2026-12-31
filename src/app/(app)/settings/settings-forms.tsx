"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, authMessage } from "@/lib/auth-client";

const FAILED = "Your changes could not be saved. Please try again.";

export function NameForm({ name }: { name: string }) {
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string }>();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("name")).trim();
    if (!value) return setNotice({ tone: "error", text: "Enter your name." });
    const { error } = await authClient.updateUser({ name: value });
    setNotice(error ? { tone: "error", text: authMessage(error, FAILED) } : { tone: "success", text: "Your name has been saved." });
  }

  return (
    <form method="post" onSubmit={save} className="space-y-4">
      <Field id="name" label="Your name">
        <Input name="name" defaultValue={name} autoComplete="name" required maxLength={100} />
      </Field>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <Button type="submit">Save name</Button>
    </form>
  );
}

export function PasswordForm() {
  const [done, setDone] = useState(false);
  if (done) return <Notice tone="success">Your password has been changed, and all other devices have been logged out.</Notice>;
  return (
    <AuthForm
      fields={["password", "newPassword"]}
      submitLabel="Change password"
      onSubmit={async ({ password, newPassword }) => {
        const { error } = await authClient.changePassword({
          currentPassword: password,
          newPassword,
          revokeOtherSessions: true,
        });
        if (error) return authMessage(error, FAILED);
        setDone(true);
      }}
    />
  );
}

export function DeleteAccount({ withPassword }: { withPassword: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  return (
    <ConfirmDelete
      label="Delete account"
      title="Delete your account?"
      description="This permanently deletes your account and all of your businesses. This action cannot be undone."
      onConfirm={async () => {
        if (withPassword && !password) return "Enter your password to confirm.";
        const { error } = await authClient.deleteUser(withPassword ? { password } : {});
        if (error?.code === "SESSION_NOT_FRESH") return "For your security, please log out and log in again before deleting your account.";
        if (error) return authMessage(error, "Your account could not be deleted. Please try again.");
        router.replace("/");
        router.refresh();
      }}
    >
      {withPassword && (
        <Field id="delete-password" label="Password">
          <Input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
      )}
    </ConfirmDelete>
  );
}
