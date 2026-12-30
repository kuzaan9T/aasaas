import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";

export async function getUser() {
  // Reading the headers first tells Next.js to render the page on each request, never at build time.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  return session?.user ?? null;
}

/** People who only use "Continue with Google" have no password here. */
export async function hasPassword() {
  const accounts = await getAuth().api.listUserAccounts({ headers: await headers() });
  return accounts.some((account) => account.providerId === "credential");
}

/** For pages: sends visitors who are not logged in to the login page. */
export async function requireUserPage() {
  return (await getUser()) ?? redirect("/login");
}
