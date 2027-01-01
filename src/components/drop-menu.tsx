"use client";

import { DropdownMenu } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

/** A button that opens a short list of choices. A button with only an icon needs an aria-label. */
export function DropMenu({ trigger, children, ...button }: { trigger: ReactNode } & ComponentProps<typeof DropdownMenu.Trigger>) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger {...button}>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} collisionPadding={12} className="z-50 w-56 rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg">{children}</DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function DropItem(props: ComponentProps<typeof DropdownMenu.Item>) {
  return <DropdownMenu.Item {...props} className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-[0.9375rem] outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground sm:min-h-9" />;
}
