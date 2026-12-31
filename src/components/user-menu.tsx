"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Avatar } from "./avatar";
import { Icon, type IconName } from "./icon";

const GROUPS: { name: string; items: [string, string, IconName][] }[] = [
  { name: "Account", items: [["/account", "My profile", "user"], ["/account/preferences", "Founder preferences", "sliders"]] },
  { name: "Workspace", items: [["/workspaces", "My businesses", "business"], ["/account/library", "My library", "library"]] },
  { name: "AI", items: [["/account/team", "My AI team", "team"], ["/account/memory", "AI memory", "memory"]] },
  { name: "Activity", items: [["/account/notifications", "Notifications", "bell"], ["/account/usage", "Usage", "usage"]] },
  { name: "System", items: [["/account/appearance", "Appearance", "appearance"], ["/account/security", "Security & privacy", "shield"]] },
  { name: "Support", items: [["/account/help", "Help & support", "help"]] },
];
const item = "flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-[0.9375rem] outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground";

export function UserMenu({ name, email, photoUrl }: { name: string; email: string; photoUrl: string | null }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  async function logOut() {
    const { error } = await authClient.signOut();
    if (error) return setFailed(true);
    router.replace("/login");
    router.refresh(); // also clears private pages kept in the browser's memory
  }

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label={`Account menu for ${name}`} className="flex cursor-pointer items-center gap-2.5 rounded-full py-1 pr-1 sm:pr-2">
        <Avatar name={name} photoUrl={photoUrl} />
        <span className="hidden max-w-40 truncate sm:block">{name}</span>
        <Icon name="chevron" className="size-4" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} collisionPadding={12} className="z-50 max-h-(--radix-dropdown-menu-content-available-height) w-72 overflow-y-auto rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg">
          <div className="px-3 pt-2 pb-3">
            <p className="font-semibold break-words">{name}</p>
            <p className="text-sm break-words text-muted-foreground">{email}</p>
          </div>
          {GROUPS.map((group) => (
            <DropdownMenu.Group key={group.name} aria-label={group.name} className="border-t py-1.5">
              {group.items.map(([href, label, icon]) => (
                <DropdownMenu.Item key={href} asChild>
                  <Link href={href} className={item}><Icon name={icon} />{label}</Link>
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Group>
          ))}
          <DropdownMenu.Item
            className={`${item} border-t`}
            onSelect={(event) => {
              event.preventDefault(); // stays open, so that a failure can be shown
              logOut();
            }}
          >
            <Icon name="logout" />{failed ? "Log out failed. Try again" : "Log out"}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
