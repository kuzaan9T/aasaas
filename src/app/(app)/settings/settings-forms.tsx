"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

const FAILED = "That did not work. Please try again.";

export function NameForm({ name }: { name: string }) {
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string }>();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("name")).trim();
    if (!value) return setNotice({ tone: "error", text: "Enter your name." });
    const { error } = await authClient.updateUser({ name: value });
    setNotice(error ? { tone: "error", text: error.message ?? FAILED } : { tone: "success", text: "Your name was saved." });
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
  if (done) return <Notice tone="success">Your password was changed. Other devices were logged out.</Notice>;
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
        if (error) return error.message ?? FAILED;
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
      description="This removes your account and all of your businesses. It cannot be undone."
      onConfirm={async () => {
        if (withPassword && !password) return "Enter your password to confirm.";
        const { error } = await authClient.deleteUser(withPassword ? { password } : {});
        if (error?.code === "SESSION_NOT_FRESH") return "For safety, log out, log in again and then delete your account.";
        if (error) return error.message ?? FAILED;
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
