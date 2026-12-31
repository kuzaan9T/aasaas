import Link from "next/link";
import { Logo } from "@/components/logo";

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
        <div className="mx-auto flex max-w-[90rem] flex-wrap gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted-foreground sm:px-6 lg:px-16 xl:px-20">
          <p className="mr-auto">The people in our photographs were made with AI. They are not customers.</p>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </footer>
    </div>
  );
}
