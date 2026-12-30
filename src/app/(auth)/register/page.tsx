import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GoogleButton } from "@/components/google-button";
import { Notice } from "@/components/notice";
import { getGoogleKeys, isRegistrationOpen } from "@/lib/env";
import { getUser } from "@/lib/session";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage() {
  if (await getUser()) redirect("/workspaces");
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Create an account</h1>
      {getGoogleKeys() && <GoogleButton />}
      {isRegistrationOpen() ? <RegisterForm /> : <Notice>Registration is not open yet. Please come back later.</Notice>}
      <p className="mt-6 text-sm text-muted-foreground">
        By creating an account you accept the{" "}
        <Link href="/terms" className="text-primary underline">
          terms
        </Link>{" "}
        and the{" "}
        <Link href="/privacy" className="text-primary underline">
          privacy policy
        </Link>
        .
      </p>
      <p className="mt-2 text-sm">
        Already registered?{" "}
        <Link href="/login" className="text-primary underline">
          Log in
        </Link>
      </p>
    </>
  );
}
