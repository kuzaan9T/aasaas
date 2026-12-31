import Link from "next/link";
import { Icon } from "@/components/icon";
import { Logo } from "@/components/logo";
import { UserMenu } from "@/components/user-menu";
import { connectDb } from "@/lib/db";
import { getFounder } from "@/lib/founder";
import { countUnread } from "@/lib/notifications";
import { requireUserPage } from "@/lib/session";

const link = "hidden rounded-md px-3 py-2 hover:bg-white/10 md:block";

/** The black frame. Each area puts its page inside it with <Frame>. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUserPage();
  const [{ photoUrl, theme }, unread] = await Promise.all([getFounder(user.id), connectDb().then(() => countUnread(user.id))]);
  return (
    <div data-theme={theme} className="min-h-dvh bg-[#101110]">
      <header className="flex h-16 items-center gap-1 px-4 text-sm font-medium text-white sm:gap-2 sm:px-6 lg:h-18">
        <span className="mr-auto"><Logo href="/workspaces" onDark /></span>
        <Link href="/workspaces" className={link}>Businesses</Link>
        <Link href="/account/team" className={link}>AI team</Link>
        <Link href="/account/memory" className={link}>AI memory</Link>
        <Link href="/account/notifications" aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"} className="relative grid size-10 place-items-center rounded-full hover:bg-white/10">
          <Icon name="bell" />
          {unread > 0 && <span aria-hidden="true" className="absolute top-0.5 right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand px-1 text-[0.6875rem] font-bold text-[#151515]">{unread > 9 ? "9+" : unread}</span>}
        </Link>
        <UserMenu name={user.name} email={user.email} photoUrl={photoUrl} />
      </header>
      {children}
    </div>
  );
}
