import Link from "next/link";
import { BAR_LINK, Shell } from "@/components/frame";
import { Icon } from "@/components/icon";
import { Messages } from "@/components/messages";
import { SessionEnded } from "@/components/session-ended";
import { UserMenu } from "@/components/user-menu";
import { connectDb } from "@/lib/db";
import { getFounder } from "@/lib/founder";
import { countUnread } from "@/lib/notifications";
import { requireUserPage } from "@/lib/session";

/** The black frame. Each area puts its page inside it with <Frame>. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUserPage();
  const [{ photoUrl, theme }, unread] = await Promise.all([getFounder(user.id), connectDb().then(() => countUnread(user.id))]);
  return (
    <Shell
      home="/workspaces"
      theme={theme}
      bar={<>
        <Link href="/workspaces" className={`hidden md:block ${BAR_LINK}`}>Businesses</Link>
        <Link href="/account/notifications" aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"} className="relative grid size-10 place-items-center rounded-full hover:bg-white/10">
          <Icon name="bell" />
          {unread > 0 && <span aria-hidden="true" className="absolute top-0.5 right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand px-1 text-[0.6875rem] font-bold text-button-foreground">{unread > 9 ? "9+" : unread}</span>}
        </Link>
        <UserMenu name={user.name} email={user.email} photoUrl={photoUrl} />
      </>}
    >
      {children}
      <SessionEnded userId={user.id} />
      <Messages />
    </Shell>
  );
}
