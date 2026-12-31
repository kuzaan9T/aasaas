"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { authClient } from "@/lib/auth-client";
import { pageAfterLogin } from "@/lib/draft";
import { SecondStep } from "./second-step";

export function LoginForm() {
  const router = useRouter();
  const [needsCode, setNeedsCode] = useState(false);
  function enter() {
    router.push(pageAfterLogin());
    router.refresh();
  }
  if (needsCode) return <SecondStep onDone={enter} onBack={() => setNeedsCode(false)} />;
  return (
    <AuthForm
      fields={["email", "password"]}
      submitLabel="Log in"
      canReset
      onSubmit={async ({ email, password }) => {
        const { data, error } = await authClient.signIn.email({ email, password, callbackURL: pageAfterLogin() });
        if (error?.code === "EMAIL_NOT_VERIFIED") {
          return "Your email address is not confirmed. We have sent you a new confirmation link.";
        }
        if (error?.status === 429) return "Too many attempts. Please wait a moment and try again.";
        if (error) return "The email or password is incorrect.";
        if (data && "twoFactorRedirect" in data) setNeedsCode(true);
        else enter();
      }}
    />
  );
}
