"use client";

import { useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { Notice } from "@/components/notice";
import { authClient, authMessage } from "@/lib/auth-client";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Reset your password</h1>
      <p className="mt-2 mb-7 text-muted-foreground">Enter your email address and we will send you a link.</p>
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
