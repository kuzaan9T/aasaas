"use client";

import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { clearForm } from "@/lib/draft";
import { Avatar } from "./avatar";
import { Icon } from "./icon";

/** The founder at the end of the sidebar. Everything else about the account stands under Settings. */
export function UserMenu({ name, email, photoUrl, closed }: { name: string; email: string; photoUrl: string | null; closed: boolean }) {
  const [state, setState] = useState<"ready" | "busy" | "failed">("ready");

  async function logOut() {
    if (state === "busy") return;
    setState("busy");
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (error) return setState("failed");
    clearForm();
    // Loads the page completely. This also clears private pages kept in the browser's memory.
    window.location.replace("/login");
  }

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label={`Account menu for ${name}`} title={closed ? name : undefined} className="mt-0.5 flex min-h-12 w-full shrink-0 cursor-pointer items-center gap-3 rounded-md px-1.5 text-left text-[0.9375rem] hover:bg-white/10 focus-visible:outline-white">
        <Avatar name={name} photoUrl={photoUrl} />
        <span className={closed ? "sr-only" : "min-w-0 flex-1 truncate"}>{name}</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content side="top" align="start" sideOffset={8} collisionPadding={12} className="z-60 w-64 rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg">
          <div className="px-3 pt-2 pb-3">
            <p className="font-semibold break-words">{name}</p>
            <p className="text-sm break-words text-muted-foreground">{email}</p>
          </div>
          <DropdownMenu.Item
            className="flex w-full cursor-pointer items-center gap-3 rounded-md border-t px-3 py-2.5 text-[0.9375rem] outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
            onSelect={(event) => {
              event.preventDefault(); // stays open, so that a failure can be shown
              logOut();
            }}
          >
            <Icon name="logout" />{{ ready: "Log out", busy: "Logging out…", failed: "Log out failed. Try again" }[state]}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
