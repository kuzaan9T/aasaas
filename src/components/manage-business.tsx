"use client";

import { DropItem, DropMenu } from "./drop-menu";
import { Notice } from "./notice";
import { useAction } from "./use-action";

/** What can be done with a whole business. Deleting stays on its profile page, away from the everyday actions. */
export function ManageBusiness({ id, name, archived }: { id: string; name: string; archived: boolean }) {
  const { busy, error, run } = useAction();
  const url = `/api/v1/workspaces/${id}`;
  return (
    <div>
      <DropMenu disabled={busy} aria-label={`Manage ${name}`} className="cursor-pointer rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-accent" trigger={busy ? "Please wait…" : "Manage"}>
        <DropItem onSelect={() => run("PUT", `${url}/archive`, { archived: !archived }, undefined, archived ? `“${name}” is active again.` : `“${name}” has been archived. Choose “Archived” above the list to find it.`)}>{archived ? "Restore" : "Archive"}</DropItem>
        <DropItem onSelect={() => run("POST", `${url}/copy`, undefined, undefined, `The profile of “${name}” has been duplicated.`)}>Duplicate profile</DropItem>
        <DropItem asChild><a href={`${url}/export`} download>Export data</a></DropItem>
      </DropMenu>
      {error && <Notice>{error}</Notice>}
    </div>
  );
}
