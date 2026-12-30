import Link from "next/link";
import { Logo } from "@/components/logo";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-4xl flex-col px-4">
      <header className="flex items-center justify-between py-5">
        <Logo href="/" />
        <Link href="/login" className="text-sm font-medium underline">
          Log in
        </Link>
      </header>
      <main className="flex-1 py-10 sm:py-16">{children}</main>
      <footer className="flex gap-6 border-t py-6 text-sm text-muted-foreground">
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </footer>
    </div>
  );
}
