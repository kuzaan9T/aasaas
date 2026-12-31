"use client";

import { useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { Notice } from "@/components/notice";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">Reset your password</h1>
      {sent ? (
        <Notice tone="success">If that address has an account, we have sent it a link to choose a new password.</Notice>
      ) : (
        <AuthForm
          fields={["email"]}
          submitLabel="Send reset link"
          onSubmit={async ({ email }) => {
            const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
            if (error) return error.message ?? "The link could not be sent. Please try again.";
            setSent(true);
          }}
        />
      )}
    </>
  );
}
