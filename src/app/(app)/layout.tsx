import Link from "next/link";
import { Logo } from "@/components/logo";
import { UserMenu } from "@/components/user-menu";
import { getFounder } from "@/lib/founder";
import { requireUserPage } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUserPage();
  const { photoUrl } = await getFounder(user.id);
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex max-w-[84rem] items-center h-16 gap-5 px-4 text-sm font-medium sm:gap-8 sm:px-6 lg:h-20 lg:px-10 lg:text-base">
          <span className="mr-auto">
            <Logo href="/workspaces" />
          </span>
          <Link href="/workspaces" className="hidden sm:block">Businesses</Link>
          <UserMenu name={user.name} email={user.email} photoUrl={photoUrl} />
        </div>
      </header>
      <main className="mx-auto max-w-[84rem] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-12">{children}</main>
    </>
  );
}
