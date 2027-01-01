import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GoogleButton } from "@/components/google-button";
import { Notice } from "@/components/notice";
import { getGoogleKeys, isRegistrationOpen } from "@/lib/env";
import { getUser } from "@/lib/session";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ idea?: string }> }) {
  // Someone who is already logged in goes straight on with the idea from the home page.
  if (await getUser()) redirect((await searchParams).idea ? "/workspaces/new" : "/start");
  return (
    <>
      <h1 className="text-[2rem] leading-tight font-bold tracking-tight">Create your account</h1>
      <p className="mt-2 mb-7 text-muted-foreground">Start with one idea. You can add the details later.</p>
      {getGoogleKeys() && <GoogleButton />}
      {isRegistrationOpen() ? <RegisterForm /> : <Notice>Registration is currently closed. Please try again later.</Notice>}
      <p className="mt-6 text-sm text-muted-foreground">
        By creating an account, you agree to the{" "}
        <Link href="/terms" className="text-primary underline">
          Terms of Service
        </Link>{" "}
        and acknowledge the{" "}
        <Link href="/privacy" className="text-primary underline">
          Privacy Policy
        </Link>
        .
      </p>
      <p className="mt-2 text-sm">
        Already have an account?{" "}
        <Link href="/login" className="text-primary underline">
          Log in
        </Link>
      </p>
    </>
  );
}
