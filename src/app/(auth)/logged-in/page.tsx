import type { Metadata } from "next";
import Link from "next/link";
import { requireUserPage } from "@/lib/session";

export const metadata: Metadata = { title: "You are logged in" };

/** Opens in the second tab, after a session ended while the founder was working in the first one. */
export default async function LoggedInPage() {
  await requireUserPage();
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">You are logged in</h1>
      <p className="mt-2 mb-6 text-muted-foreground">Close this tab and return to the page you were working on. Everything you entered is still there, so you can save it now.</p>
      <Link href="/workspaces" className="font-medium text-primary underline">Or open your businesses here</Link>
    </>
  );
}
