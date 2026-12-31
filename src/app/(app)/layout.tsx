import Link from "next/link";
import { Icon } from "@/components/icon";
import { Logo } from "@/components/logo";
import { UserMenu } from "@/components/user-menu";
import { connectDb } from "@/lib/db";
import { getFounder } from "@/lib/founder";
import { countUnread } from "@/lib/notifications";
import { requireUserPage } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUserPage();
  const [{ photoUrl, theme }, unread] = await Promise.all([getFounder(user.id), connectDb().then(() => countUnread(user.id))]);
  return (
    <div data-theme={theme}>
      <header className="border-b">
        <div className="mx-auto flex max-w-[84rem] items-center h-16 gap-5 px-4 text-sm font-medium sm:gap-8 sm:px-6 lg:h-20 lg:px-10 lg:text-base">
          <span className="mr-auto">
            <Logo href="/workspaces" />
          </span>
          <Link href="/workspaces" className="hidden sm:block">Businesses</Link>
          <Link href="/account/notifications" aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"} className="relative -mr-2 grid size-10 place-items-center rounded-full hover:bg-accent sm:-mr-4">
            <Icon name="bell" />
            {unread > 0 && <span aria-hidden="true" className="absolute top-0.5 right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand px-1 text-[0.6875rem] font-bold text-[#1a2423]">{unread > 9 ? "9+" : unread}</span>}
          </Link>
          <UserMenu name={user.name} email={user.email} photoUrl={photoUrl} />
        </div>
      </header>
      <main className="mx-auto max-w-[84rem] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-12">{children}</main>
    </div>
  );
}
