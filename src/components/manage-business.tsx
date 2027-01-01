"use client";

import { DropdownMenu } from "radix-ui";
import { Notice } from "./notice";
import { useAction } from "./use-action";

const item = "flex w-full cursor-pointer items-center rounded-md px-3 py-2 text-[0.9375rem] outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground";

/** What can be done with a whole business. Deleting stays on its profile page, away from the everyday actions. */
export function ManageBusiness({ id, name, archived }: { id: string; name: string; archived: boolean }) {
  const { busy, error, run } = useAction();
  const url = `/api/v1/workspaces/${id}`;
  return (
    <div>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger disabled={busy} aria-label={`Manage ${name}`} className="cursor-pointer rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-accent">{busy ? "Please wait…" : "Manage"}</DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={6} collisionPadding={12} className="z-50 w-56 rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg">
            <DropdownMenu.Item className={item} onSelect={() => run("PUT", `${url}/archive`, { archived: !archived }, undefined, archived ? `“${name}” is active again.` : `“${name}” has been archived. Choose “Archived” above the list to find it.`)}>{archived ? "Restore" : "Archive"}</DropdownMenu.Item>
            <DropdownMenu.Item className={item} onSelect={() => run("POST", `${url}/copy`, undefined, undefined, `The profile of “${name}” has been duplicated.`)}>Duplicate profile</DropdownMenu.Item>
            <DropdownMenu.Item className={item} asChild><a href={`${url}/export`} download>Export data</a></DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {error && <Notice>{error}</Notice>}
    </div>
  );
}
