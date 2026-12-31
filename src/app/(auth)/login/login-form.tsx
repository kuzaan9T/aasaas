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
          return "Your email is not confirmed yet. We have sent you a new link.";
        }
        if (error?.status === 429) return "Too many attempts. Wait a moment and try again.";
        if (error) return "The email or password is not correct.";
        router.push(pageAfterLogin());
        router.refresh();
      }}
    />
  );
}
