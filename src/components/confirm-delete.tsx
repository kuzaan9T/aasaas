"use client";

import { type ReactNode, useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Notice } from "./notice";

type Props = {
  label: string;
  title: string;
  description: string;
  /** A calm button for pages on which deleting is not the main thing. */
  quiet?: boolean;
  children?: ReactNode;
  /** Returns an error message, or nothing when it worked. */
  onConfirm: () => Promise<string | undefined>;
};

export function ConfirmDelete({ label, title, description, quiet, children, onConfirm }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function confirm() {
    setBusy(true);
    setError(await onConfirm());
    setBusy(false);
  }

  return (
    <AlertDialog onOpenChange={() => setError(undefined)}>
      <AlertDialogTrigger asChild>
        <Button variant={quiet ? "ghost" : "destructive"} className={quiet ? "text-destructive hover:text-destructive" : ""}>{label}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        {error && <Notice>{error}</Notice>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button variant="destructive" disabled={busy} onClick={confirm}>
            {busy ? "Deleting…" : label}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
