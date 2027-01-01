"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "@/components/use-action";
import { callApi } from "@/lib/api-client";

/** Rename and delete, for the items that belong to the founder alone. */
export function ItemActions({ url, name, what }: { url: string; name: string; what: "document" | "conversation" }) {
  const router = useRouter();
  const { busy, error, run } = useAction();
  const [editing, setEditing] = useState(false);
  async function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await run("PUT", url, { title: new FormData(event.currentTarget).get("title") }, undefined, "The new name has been saved.")) setEditing(false);
  }
  if (editing) {
    return (
      <form onSubmit={rename} className="space-y-3">
        <div className="flex flex-wrap gap-3">
          <Input name="title" aria-label="New name" defaultValue={name} required minLength={2} maxLength={120} autoFocus className="min-w-52 flex-1" />
          <Button type="submit" disabled={busy}>Save name</Button>
          <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
        </div>
        {error && <Notice>{error}</Notice>}
      </form>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="ghost" onClick={() => setEditing(true)}>Rename</Button>
      <ConfirmDelete quiet label="Delete" title={`Delete this ${what}?`}
        description={what === "document" ? "The stored text will be deleted. Information you have already confirmed will remain in your plan." : "All questions and answers in it are removed. Memories you confirmed and figures you approved stay."}
        onConfirm={async () => {
          const result = await callApi("DELETE", url);
          if (!result.ok) return result.error;
          router.push("/account/library");
          router.refresh();
        }} />
    </div>
  );
}
