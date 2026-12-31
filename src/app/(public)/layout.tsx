import Link from "next/link";
import { BAR_LINK, Shell } from "@/components/frame";

// The public pages are built once. Building them again each day keeps the year in the footer right.
export const revalidate = 86400;

const legal = "py-1 text-white/85 underline-offset-4 hover:underline";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell
      home="/"
      bar={<>
        <Link href="/demo" className={BAR_LINK}>Explore a demo</Link>
        <Link href="/login" className={BAR_LINK}>Log in</Link>
      </>}
    >
      <main className="flex-1 overflow-clip rounded-3xl bg-background lg:mx-3">{children}</main>
      <footer className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-4 py-6 text-sm text-white/75 sm:px-6">
        <div>
          <p>© {new Date().getFullYear()} Aasaas</p>
          <p className="mt-1 text-xs">AI-generated imagery for illustrative purposes.</p>
        </div>
        <nav aria-label="Legal" className="flex gap-6 whitespace-nowrap">
          <Link href="/privacy" className={legal}>Privacy Policy</Link>
          <Link href="/terms" className={legal}>Terms of Service</Link>
        </nav>
      </footer>
    </Shell>
  );
}
