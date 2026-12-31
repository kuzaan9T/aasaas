import Link from "next/link";
import { Logo } from "@/components/logo";

// The public pages are built once. Building them again each day keeps the year in the footer right.
export const revalidate = 86400;

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-background">
        <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-5 px-4 text-sm font-medium sm:gap-8 sm:px-6 sm:text-base lg:h-20 lg:px-16 xl:px-20">
          <span className="mr-auto"><Logo href="/" /></span>
          <Link href="/demo" className="py-2 underline-offset-4 hover:underline">Explore a demo</Link>
          <Link href="/login" className="py-2 underline-offset-4 hover:underline">Log in</Link>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-[90rem] flex-wrap items-end justify-between gap-x-6 gap-y-3 px-4 py-6 text-sm text-muted-foreground sm:px-6 lg:px-16 xl:px-20">
          <div>
            <p>© {new Date().getFullYear()} Aasaas</p>
            <p className="mt-1 text-xs">AI-generated imagery for illustrative purposes.</p>
          </div>
          <nav aria-label="Legal" className="flex gap-6 whitespace-nowrap">
            <Link href="/privacy" className="py-1 underline-offset-4 hover:underline">Privacy Policy</Link>
            <Link href="/terms" className="py-1 underline-offset-4 hover:underline">Terms of Service</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
