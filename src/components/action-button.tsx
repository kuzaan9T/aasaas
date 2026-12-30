"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "./notice";
import { useAction } from "./use-action";

type Props = {
  url: string;
  body?: unknown;
  label: string;
  busyLabel?: string;
  variant?: ComponentProps<typeof Button>["variant"];
};

/** A button that performs one action and shows an error next to itself when it fails. */
export function ActionButton({ url, body, label, busyLabel = "Please wait...", variant }: Props) {
  const { busy, error, run } = useAction();
  return (
    <div className="space-y-2">
      <Button variant={variant} disabled={busy} onClick={() => run("POST", url, body)}>
        {busy ? busyLabel : label}
      </Button>
      {error && <Notice>{error}</Notice>}
    </div>
  );
}
