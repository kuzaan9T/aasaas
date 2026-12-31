"use client";

import { useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { Notice } from "@/components/notice";
import { authClient } from "@/lib/auth-client";
import { pageAfterLogin } from "@/lib/draft";

export function RegisterForm() {
  const [sentTo, setSentTo] = useState<string>();
  if (sentTo) {
    // The same message appears when the address is already registered, so this
    // page cannot be used to find out who has an account.
    return (
      <Notice tone="success">
        We sent a link to {sentTo}. Open it to confirm your email. If you already have an account, log in instead.
      </Notice>
    );
  }
  return (
    <AuthForm
      fields={["name", "email", "newPassword"]}
      submitLabel="Create account"
      onSubmit={async ({ name, email, newPassword }) => {
        const { error } = await authClient.signUp.email({
          name,
          email,
          password: newPassword,
          callbackURL: pageAfterLogin(),
        });
        if (error) return error.message ?? "The account could not be created. Please try again.";
        setSentTo(email);
      }}
    />
  );
}
