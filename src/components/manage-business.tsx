"use client";

import { useRouter } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import { callApi } from "@/lib/api-client";
import { Notice } from "./notice";

const item = "flex w-full cursor-pointer items-center rounded-md px-3 py-2 text-[0.9375rem] outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground";

/** What can be done with a whole business. Deleting stays on its profile page, away from the everyday actions. */
export function ManageBusiness({ id, name, archived }: { id: string; name: string; archived: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const url = `/api/v1/workspaces/${id}`;
  async function act(request: ReturnType<typeof callApi>) {
    const result = await request;
    setError(result.ok ? undefined : result.error);
    router.refresh();
  }
  return (
    <div>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger aria-label={`Manage ${name}`} className="cursor-pointer rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-accent">Manage</DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={6} collisionPadding={12} className="z-50 w-56 rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg">
            <DropdownMenu.Item className={item} onSelect={() => act(callApi("PUT", `${url}/archive`, { archived: !archived }))}>{archived ? "Restore" : "Archive"}</DropdownMenu.Item>
            <DropdownMenu.Item className={item} onSelect={() => act(callApi("POST", `${url}/copy`))}>Duplicate profile</DropdownMenu.Item>
            <DropdownMenu.Item className={item} asChild><a href={`${url}/export`} download>Export data</a></DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {error && <Notice>{error}</Notice>}
    </div>
  );
}
