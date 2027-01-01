import { getSessionCookie } from "better-auth/cookies";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";
import { loginPath, safePath } from "./return-to";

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

/**
 * For public pages, which change only their buttons for a user. Visitors without a login cookie cost no
 * database request, and a problem with the database never stops a public page.
 */
export async function getVisitor() {
  if (!getSessionCookie(await headers())) return null;
  return getUser().catch(() => null);
}

/** For pages: sends visitors who are not logged in to the login page, which leads them back afterwards. */
export async function requireUserPage() {
  const user = await getUser();
  if (user) return user;
  const requestHeaders = await headers();
  // A login cookie without a valid session: the session has ended.
  redirect(loginPath(safePath(requestHeaders.get("x-page")), Boolean(getSessionCookie(requestHeaders))));
}
