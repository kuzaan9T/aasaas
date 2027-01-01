"use client";

import { useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { authClient } from "@/lib/auth-client";
import { pageAfterLogin } from "@/lib/draft";
import { SecondStep } from "./second-step";

/** `next` is the page that asked for the login. */
export function LoginForm({ next }: { next: string | null }) {
  const [needsCode, setNeedsCode] = useState(false);
  // Loads the page completely, so nothing of the time before the login is shown again.
  // It never finishes: the form stays busy until the new page is there.
  function enter() {
    window.location.assign(pageAfterLogin(next));
    return new Promise<never>(() => {});
  }
  if (needsCode) return <SecondStep onDone={enter} onBack={() => setNeedsCode(false)} />;
  return (
    <AuthForm
      fields={["email", "password"]}
      submitLabel="Log in"
      canReset
      onSubmit={async ({ email, password }) => {
        const { data, error } = await authClient.signIn.email({ email, password, callbackURL: pageAfterLogin(next) });
        if (error?.code === "EMAIL_NOT_VERIFIED") {
          return "Your email address is not confirmed. We have sent you a new confirmation link.";
        }
        if (error?.status === 429) return "Too many attempts. Please wait a moment and try again.";
        if (error) return "The email or password is incorrect.";
        if (data && "twoFactorRedirect" in data) setNeedsCode(true);
        else await enter();
      }}
    />
  );
}
