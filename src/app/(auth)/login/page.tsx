import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GoogleButton } from "@/components/google-button";
import { Notice } from "@/components/notice";
import { getGoogleKeys } from "@/lib/env";
import { getUser } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getUser()) redirect("/workspaces");
  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">Log in</h1>
      {(await searchParams).error && (
        <div className="mb-6">
          <Notice>
            Google login did not work. If you already registered with this email, open the confirmation link we sent you
            first, or log in with your password.
          </Notice>
        </div>
      )}
      {getGoogleKeys() && <GoogleButton />}
      <LoginForm />
      <p className="mt-6 text-sm">
        <Link href="/forgot-password" className="text-primary underline">
          Forgot your password?
        </Link>
      </p>
      <p className="mt-2 text-sm">
        New here?{" "}
        <Link href="/register" className="text-primary underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
