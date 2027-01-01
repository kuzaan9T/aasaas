"use client";

import { useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { authClient, authMessage } from "@/lib/auth-client";

export function RegisterForm() {
  const [sentTo, setSentTo] = useState<string>();
  const [again, setAgain] = useState<"busy" | "sent" | "failed">();

  async function sendAgain(email: string) {
    setAgain("busy");
    const { error } = await authClient.sendVerificationEmail({ email, callbackURL: "/welcome" }).catch(() => ({ error: true }));
    setAgain(error ? "failed" : "sent");
  }

  if (sentTo) {
    // The same message appears when the address is already registered, so this
    // page cannot be used to find out who has an account.
    return (
      <div className="space-y-4">
        <Notice tone="success">
          Check {sentTo} for a confirmation link. If you already have an account, log in instead.
        </Notice>
        <p className="text-sm text-muted-foreground">The email can take a minute. Please look in your spam folder as well.</p>
        {again === "failed" && <Notice>The link could not be sent. Please wait a minute and try again.</Notice>}
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" disabled={again === "busy" || again === "sent"} onClick={() => sendAgain(sentTo)}>
            {again === "busy" ? "Sending…" : again === "sent" ? "Link sent again" : "Send the link again"}
          </Button>
          <Button variant="ghost" onClick={() => { setSentTo(undefined); setAgain(undefined); }}>Use a different email address</Button>
        </div>
      </div>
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
          callbackURL: "/welcome",
        });
        if (error) return authMessage(error, "Your account could not be created. Please try again.");
        setSentTo(email);
      }}
    />
  );
}
