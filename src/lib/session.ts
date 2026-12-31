import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";

export async function getUser() {
  // Reading the headers first tells Next.js to render the page on each request, never at build time.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  return session?.user ?? null;
}

/** Every device that is logged in. The library's own list refuses logins older than one day. */
export async function listDevices(userId: string) {
  const { internalAdapter } = await getAuth().$context;
  return (await internalAdapter.listSessions(userId)).filter((session) => session.expiresAt > new Date());
}

/** For pages: sends visitors who are not logged in to the login page. */
export async function requireUserPage() {
  return (await getUser()) ?? redirect("/login");
}
