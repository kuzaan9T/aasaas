"use client";

import { type ComponentProps, useState } from "react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Notice } from "./notice";
import { useAction } from "./use-action";

type Props = {
  url: string;
  body?: unknown;
  label: string;
  busyLabel?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  /** Shown when it worked. */
  done?: string;
  /** Asks first. For work that costs money or cannot be taken back. */
  confirm?: { title: string; text: string; go: string };
};

/** A button that performs one action and shows an error next to itself when it fails. */
export function ActionButton({ url, body, label, busyLabel = "Please wait…", variant, done, confirm }: Props) {
  const { busy, error, run } = useAction();
  const [asking, setAsking] = useState(false);
  const act = () => run("POST", url, body, undefined, done);
  return (
    <div className="space-y-2">
      <Button variant={variant} disabled={busy} onClick={() => (confirm ? setAsking(true) : act())}>
        {busy ? busyLabel : label}
      </Button>
      {error && <Notice>{error}</Notice>}
      {confirm && (
        <AlertDialog open={asking} onOpenChange={setAsking}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{confirm.title}</AlertDialogTitle>
              <AlertDialogDescription>{confirm.text}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <Button onClick={() => { setAsking(false); act(); }}>{confirm.go}</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
