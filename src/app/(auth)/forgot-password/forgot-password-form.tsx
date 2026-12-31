"use client";

import { useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { Notice } from "@/components/notice";
import { authClient, authMessage } from "@/lib/auth-client";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">Reset your password</h1>
      {sent ? (
        <Notice tone="success">If an account exists for this email address, we have sent a password reset link to it.</Notice>
      ) : (
        <AuthForm
          fields={["email"]}
          submitLabel="Send reset link"
          onSubmit={async ({ email }) => {
            const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
            if (error) return authMessage(error, "The link could not be sent. Please try again.");
            setSent(true);
          }}
        />
      )}
    </>
  );
}
