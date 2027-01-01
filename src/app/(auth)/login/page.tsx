import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GoogleButton } from "@/components/google-button";
import { Notice } from "@/components/notice";
import { getGoogleKeys } from "@/lib/env";
import { safePath } from "@/lib/return-to";
import { getUser } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

type Search = { error?: string; next?: string; ended?: string };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { error, next: wanted, ended } = await searchParams;
  const next = safePath(wanted);
  if (await getUser()) redirect(next ?? "/start");
  // An old confirmation link leads to the start page with an error, and from there to this page.
  const oldLink = /^\/(start|welcome)\?error=/.test(next ?? "");
  return (
    <>
      <h1 className="text-[2rem] leading-tight font-bold tracking-tight">Log in</h1>
      <p className="mt-2 mb-7 text-muted-foreground">Welcome back. Continue building your business.</p>
      {error ? (
        <div className="mb-6">
          <Notice>
            Google login was unsuccessful. If you registered with this email address, confirm it using the link we sent you, or log in with your password.
          </Notice>
        </div>
      ) : oldLink ? (
        <div className="mb-6">
          <Notice>This confirmation link has expired or has already been used. Log in with your password. If your address is not confirmed yet, we will send you a new link.</Notice>
        </div>
      ) : next && (
        <div className="mb-6">
          <Notice tone="success">{ended ? "Your session has ended. After you log in, you will return to where you were." : "Please log in to continue. You will then return to the page you opened."}</Notice>
        </div>
      )}
      {getGoogleKeys() && <GoogleButton next={oldLink ? null : next} />}
      <LoginForm next={oldLink ? null : next} />
      <p className="mt-6 text-sm">
        New to Aasaas?{" "}
        <Link href="/register" className="text-primary underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
