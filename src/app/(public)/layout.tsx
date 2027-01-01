import Link from "next/link";
import { BAR_LINK, Shell } from "@/components/frame";
import { SiteFooter } from "@/components/site-footer";
import { ThemeButton } from "@/components/theme-button";
import { Button } from "@/components/ui/button";
import { getVisitor } from "@/lib/session";
import { browserTheme } from "@/lib/theme";

/** The server checks the login first, so the right buttons are there from the first moment. */
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [user, theme] = await Promise.all([getVisitor(), browserTheme()]);
  return (
    <Shell
      bar={<>
        {!user && <Link href="/demo" className={`hidden sm:block ${BAR_LINK}`}>Demo</Link>}
        {!user && <Link href="/login" className={BAR_LINK}>Log in</Link>}
        <ThemeButton theme={theme} loggedIn={Boolean(user)} />
        <Button asChild className="ml-1"><Link href={user ? "/start" : "/register"}>{user ? "Open workspace" : "Create account"}</Link></Button>
      </>}
    >
      <main id="content" tabIndex={-1} className="flex-1 overflow-clip outline-none">{children}</main>
      <SiteFooter />
    </Shell>
  );
}
