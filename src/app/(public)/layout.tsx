import Link from "next/link";
import { BAR_LINK, Shell } from "@/components/frame";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";

// The public pages are built once. Building them again each day keeps the year in the footer right.
export const revalidate = 86400;

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell
      home="/"
      bar={<>
        <Link href="/demo" className={`hidden sm:block ${BAR_LINK}`}>Explore a demo</Link>
        <Link href="/login" className={BAR_LINK}>Log in</Link>
        <Button asChild className="ml-1 h-9"><Link href="/register">Create account</Link></Button>
      </>}
    >
      <main className="flex-1 overflow-clip rounded-3xl bg-background lg:mx-3">{children}</main>
      <SiteFooter />
    </Shell>
  );
}
