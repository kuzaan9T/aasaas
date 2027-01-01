"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useState } from "react";
import { DropItem, DropMenu } from "@/components/drop-menu";
import { Icon } from "@/components/icon";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { useAction } from "@/components/use-action";
import { callApi } from "@/lib/api-client";
import { NOTIFICATION_TYPES, type NotificationSettings, type NotificationType, OPTIONAL_TYPES } from "@/lib/notification-types";

const URL = "/api/v1/account/notifications";

const KINDS: [NotificationType, string][] = [["approval", "Decisions"], ["failure", "Errors"], ["task", "Tasks"], ["risk", "Risks"], ["finance", "Finances"], ["security", "Security"]];

/** All and Unread are always visible. The kinds of messages are behind one button. */
export function Filters({ show }: { show: string }) {
  const kind = KINDS.find(([value]) => value === show)?.[1];
  return (
    <nav aria-label="Filter notifications" className="-mt-4 flex flex-wrap gap-2">
      {[["", "All"], ["unread", "Unread"]].map(([value, label]) => (
        <Link key={value} href={value ? `?show=${value}` : "/account/notifications"} scroll={false} aria-current={show === value ? "true" : undefined} className="chip">{label}</Link>
      ))}
      <DropMenu aria-current={kind ? "true" : undefined} className="chip cursor-pointer gap-2" trigger={<>{kind ? `Filter: ${kind}` : "Filter"}<Icon name="chevron" className="size-4" /></>}>
        {KINDS.map(([value, label]) => (
          <DropItem key={value} asChild>
            <Link href={`?show=${value}`} scroll={false} aria-current={show === value ? "true" : undefined}>{label}{show === value && <Icon name="check" className="size-4 text-primary" />}</Link>
          </DropItem>
        ))}
      </DropMenu>
    </nav>
  );
}

/** Opens the related page and marks the message as read. The menu marks it without opening it. */
export function NotificationLink({ id, title, href, unread, children }: { id: string; title: string; href: string; unread: boolean; children: ReactNode }) {
  const router = useRouter();
  const { busy, error, run } = useAction();
  const read = async () => {
    if (unread && (await callApi("POST", URL, { id })).ok) router.refresh();
  };
  return (
    <div className="flex items-start gap-3 py-4 hover:bg-accent sm:px-3">
      <span aria-hidden="true" className={`mt-2 size-2.5 shrink-0 rounded-full ${unread ? "bg-brand" : ""}`} />
      <div className="min-w-0 flex-1">
        <Link href={href} onClick={read} className="block">{children}</Link>
        {error && <Notice>{error}</Notice>}
      </div>
      {unread && (
        <DropMenu disabled={busy} aria-label={`Actions for ${title}`} className="-my-1.5 grid size-11 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-background" trigger={<Icon name="dots" />}>
          <DropItem onSelect={() => run("POST", URL, { id }, undefined, "Marked as read.")}>Mark as read</DropItem>
        </DropMenu>
      )}
    </div>
  );
}

export function ReadAll() {
  const { busy, error, run } = useAction();
  return (
    <div>
      <Button variant="outline" disabled={busy} onClick={() => run("POST", URL, {}, undefined, "All notifications are marked as read.")}>Mark all as read</Button>
      {error && <Notice>{error}</Notice>}
    </div>
  );
}

export function SettingsForm({ initial }: { initial: NotificationSettings }) {
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const shown = form.getAll("shown");
    setSaved(await run("PUT", URL, { muted: OPTIONAL_TYPES.filter((type) => !shown.includes(type)), email: form.getAll("email") }));
  }
  const box = "size-5 accent-primary";
  return (
    <form onSubmit={save} onChange={() => setSaved(false)} className="mt-4 space-y-5">
      <table className="w-full">
        <thead>
          <tr className="border-b text-left text-sm text-muted-foreground">
            <th className="py-2 pr-3 font-medium">Event</th><th className="w-20 py-2 text-center font-medium">In Aasaas</th><th className="w-20 py-2 text-center font-medium">By email</th>
          </tr>
        </thead>
        <tbody className="divide-y border-b">
          {(Object.entries(NOTIFICATION_TYPES) as [NotificationType, string][]).map(([type, label]) => (
            <tr key={type}>
              <th scope="row" className="py-3 pr-3 text-left font-normal">{label}</th>
              <td className="py-3 text-center"><input type="checkbox" name="shown" value={type} defaultChecked={type === "security" || !initial.muted.includes(type)} disabled={type === "security"} aria-label={`${label} in Aasaas`} className={box} /></td>
              <td className="py-3 text-center"><input type="checkbox" name="email" value={type} defaultChecked={initial.email.includes(type)} aria-label={`${label} by email`} className={box} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm text-muted-foreground">Messages about account security are always shown. An email is sent only when the event is also shown in Aasaas.</p>
      {error && <Notice>{error}</Notice>}
      {saved && <Notice tone="success">Your notification settings have been saved.</Notice>}
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save settings"}</Button>
    </form>
  );
}
