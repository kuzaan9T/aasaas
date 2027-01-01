"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Field } from "@/components/field";
import { showMessage } from "@/components/messages";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "@/components/use-action";
import { authClient, authMessage } from "@/lib/auth-client";

const FAILED = "Your changes could not be saved. Please try again.";

export function EmailForm() {
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string }>();
  const [busy, setBusy] = useState(false);

  async function change(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newEmail = String(new FormData(event.currentTarget).get("newEmail")).trim();
    setBusy(true);
    const { error } = await authClient.changeEmail({ newEmail, callbackURL: "/account/security" });
    setBusy(false);
    setNotice(error ? { tone: "error", text: authMessage(error, "Your email address could not be changed. Check the address and try again.") } : { tone: "success", text: "Open the link we sent to your current address. After that, we send a second link to the new one. Your address changes when both are confirmed." });
  }

  return (
    <form method="post" onSubmit={change} className="space-y-4">
      <Field id="newEmail" label="New email address">
        <Input name="newEmail" type="email" autoComplete="email" required maxLength={200} />
      </Field>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <Button type="submit" variant="outline" disabled={busy}>{busy ? "Please wait…" : "Change email address"}</Button>
    </form>
  );
}

export function GoogleConnection({ accountId, removable }: { accountId?: string; removable: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const connected = Boolean(accountId);
  async function change() {
    const result = accountId
      ? await authClient.unlinkAccount({ accountId })
      : await authClient.linkSocial({ provider: "google", callbackURL: "/account/security" });
    if (result.error) return setError(result.error.code === "SESSION_NOT_FRESH" ? "For your security, please log out and log in again first." : "This could not be changed. Please try again.");
    router.refresh();
  }
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">
        {!connected
          ? "Not connected. After connecting, you can also log in with Google."
          : removable ? "Connected. You can log in with Google or with your password." : "Connected. This is your only way to log in, so it cannot be disconnected until you add a password."}
      </p>
      {error && <Notice>{error}</Notice>}
      {(!connected || removable) && <Button variant="outline" onClick={change}>{connected ? "Disconnect Google" : "Connect Google"}</Button>}
    </div>
  );
}

export function LogOutDevice({ id }: { id: string }) {
  const { busy, error, run } = useAction();
  return (
    <div>
      <Button variant="outline" disabled={busy} onClick={() => run("DELETE", `/api/v1/account/sessions/${id}`, undefined, undefined, "The device has been logged out.")}>Log out</Button>
      {error && <Notice>{error}</Notice>}
    </div>
  );
}

export function LogOutOthers() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-3">
      <Button
        variant="outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const { error } = await authClient.revokeOtherSessions().catch(() => ({ error: true }));
          setBusy(false);
          setFailed(Boolean(error));
          if (!error) showMessage("All other devices have been logged out.");
          router.refresh();
        }}
      >
        Log out all other devices
      </Button>
      {failed && <Notice>The other devices could not be logged out. Please try again.</Notice>}
    </div>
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
