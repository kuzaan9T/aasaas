import Link from "next/link";
import { BAR_LINK, Shell } from "@/components/frame";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { getVisitor } from "@/lib/session";

/** The server checks the login first, so the right buttons are there from the first moment. */
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const user = await getVisitor();
  return (
    <Shell
      home="/"
      bar={<>
        <Link href="/demo" className={`hidden sm:block ${BAR_LINK}`}>Explore a demo</Link>
        {user ? (
          <Button asChild className="ml-1 h-9"><Link href="/workspaces">Open workspace</Link></Button>
        ) : (
          <>
            <Link href="/login" className={BAR_LINK}>Log in</Link>
            <Button asChild className="ml-1 h-9"><Link href="/register">Create account</Link></Button>
          </>
        )}
      </>}
    >
      <main id="content" tabIndex={-1} className="flex-1 overflow-clip rounded-3xl bg-background lg:mx-3">{children}</main>
      <SiteFooter loggedIn={Boolean(user)} />
    </Shell>
  );
}
