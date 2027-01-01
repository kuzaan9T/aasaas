import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { formatTime } from "@/lib/format-date";
import { getFounder } from "@/lib/founder";
import { NOTIFICATION_TYPES, type NotificationType } from "@/lib/notification-types";
import { countUnread, notificationSettings } from "@/lib/notifications";
import { requireUserPage } from "@/lib/session";
import { NotificationModel } from "@/models/notification";
import { Filters, NotificationLink, ReadAll, SettingsForm } from "./notification-forms";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const user = await requireUserPage();
  const { show = "" } = await searchParams;
  const type = show in NOTIFICATION_TYPES ? (show as NotificationType) : null;
  const { profile } = await getFounder(user.id);
  const [items, unread, settings] = await Promise.all([
    NotificationModel.find({ userId: user.id, ...(show === "unread" && { readAt: null }), ...(type && { type }) }).sort({ createdAt: -1 }).limit(100).lean(),
    countUnread(user.id),
    notificationSettings(user.id),
  ]);
  return (
    <div className="max-w-3xl space-y-14">
      <section>
        <PageTitle title="Notifications" action={unread > 0 && <ReadAll />}>{unread === 0 ? "You are up to date." : `${unread} unread`}</PageTitle>
        <Filters show={show} />
        {items.length === 0 ? (
          <p className="mt-8 text-muted-foreground">{show ? "No notifications of this kind." : "Nothing yet. Aasaas tells you here when a plan is ready, a task is due or something needs your attention."}</p>
        ) : (
          <ul className="mt-6 divide-y border-y">
            {items.map((n) => (
              <li key={String(n._id)}>
                <NotificationLink id={String(n._id)} title={n.title} href={n.href} unread={n.readAt === null}>
                  <span className={`block break-words ${n.readAt ? "" : "font-semibold"}`}>{n.title}{!n.readAt && <span className="sr-only"> (unread)</span>}</span>
                  {n.body && <span className="block break-words text-muted-foreground">{n.body}</span>}
                  <span className="block text-sm text-muted-foreground">{formatTime(n.createdAt, profile.timeZone)}</span>
                </NotificationLink>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm text-muted-foreground">Notifications are removed after 90 days.</p>
      </section>
      <section>
        <h2 className="text-xl font-semibold">What you want to hear about</h2>
        <SettingsForm initial={settings} />
      </section>
    </div>
  );
}
