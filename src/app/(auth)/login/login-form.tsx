"use client";

import { useRouter } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { authClient } from "@/lib/auth-client";
import { pageAfterLogin } from "@/lib/draft";

export function LoginForm() {
  const router = useRouter();
  return (
    <AuthForm
      fields={["email", "password"]}
      submitLabel="Log in"
      onSubmit={async ({ email, password }) => {
        const { error } = await authClient.signIn.email({ email, password, callbackURL: pageAfterLogin() });
        if (error?.code === "EMAIL_NOT_VERIFIED") {
          return "Your email address is not confirmed. We have sent you a new confirmation link.";
        }
        if (error?.status === 429) return "Too many attempts. Please wait a moment and try again.";
        if (error) return "The email or password is incorrect.";
        router.push(pageAfterLogin());
        router.refresh();
      }}
    />
  );
}
