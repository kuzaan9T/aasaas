import Link from "next/link";
import { Logo } from "@/components/logo";
import { LogoutButton } from "@/components/logout-button";
import { requireUserPage } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUserPage();
  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl items-center gap-5 px-4 py-3 text-sm">
          <span className="mr-auto">
            <Logo href="/workspaces" />
          </span>
          <Link href="/workspaces">Businesses</Link>
          <Link href="/settings">Settings</Link>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">{children}</main>
    </>
  );
}
