"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { Notice } from "@/components/notice";
import { authClient, authMessage } from "@/lib/auth-client";

export function ResetPasswordForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <Notice tone="success">
        Your password has been changed.{" "}
        <Link href="/login" className="underline">
          Log in
        </Link>
      </Notice>
    );
  }
  return (
    <AuthForm
      fields={["newPassword"]}
      submitLabel="Save new password"
      onSubmit={async ({ newPassword }) => {
        const { error } = await authClient.resetPassword({ newPassword, token });
        if (error) return authMessage(error, "Your password could not be changed. Please request a new link.");
        setDone(true);
      }}
    />
  );
}
