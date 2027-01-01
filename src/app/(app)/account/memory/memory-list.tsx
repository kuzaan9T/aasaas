"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { ConfirmDeleteItem } from "@/components/confirm-delete-item";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";
import { MEMORY_SCOPES, type MemoryScope } from "@/lib/chat-schema";

export type MemoryView = { id: string; text: string; scope: MemoryScope; status: "suggested" | "confirmed"; business: string; origin: string; conversation: string | null };
const API = "/api/v1/account/memory";

export function NewMemory({ businesses }: { businesses: [string, string][] }) {
  const { busy, error, run } = useAction();
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (await run("POST", API, Object.fromEntries(new FormData(form)), undefined, "Your note has been saved.")) form.reset();
  }
  return (
    <form onSubmit={add} className="space-y-4">
      <h3 className="text-xl font-semibold">Add a note</h3>
      <Field id="text" label="What should your AI team remember?" hint="For example: I do not work on Fridays. Never save passwords, account numbers or details of other people.">
        <Textarea name="text" rows={2} required maxLength={300} />
      </Field>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1 sm:max-w-xs">
          <Field id="workspaceId" label="About">
            <Select name="workspaceId"><option value="">You, for every business</option>{businesses.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</Select>
          </Field>
        </div>
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save note"}</Button>
      </div>
      {error && <Notice>{error}</Notice>}
    </form>
  );
}

export function MemoryList({ items }: { items: MemoryView[] }) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<MemoryScope | "">("");
  const suggested = items.filter((m) => m.status === "suggested");
  const confirmed = items.filter((m) => m.status === "confirmed");
  const shown = confirmed.filter((m) => (!scope || m.scope === scope) && `${m.text} ${m.business}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      {suggested.length > 0 && (
        <section>
          <h3 className="text-xl font-semibold">Suggestions to review</h3>
          <p className="mt-1 text-muted-foreground">These notes are not used until you confirm them.</p>
          <ul className="mt-4 divide-y border-y">{suggested.map((m) => <Item key={m.id} memory={m} />)}</ul>
        </section>
      )}
      <section>
        <h3 className="text-xl font-semibold">What your AI team remembers</h3>
        {confirmed.length === 0 ? (
          <p className="mt-2 text-muted-foreground">Nothing yet. Add a note above, or confirm a suggestion in a conversation.</p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap gap-3">
              <Input type="search" aria-label="Search notes" placeholder="Search notes" value={query} onChange={(event) => setQuery(event.target.value)} className="min-w-48 flex-1" />
              <Select aria-label="Show" value={scope} onChange={(event) => setScope(event.target.value as MemoryScope | "")} className="w-auto">
                <option value="">All notes</option>
                {Object.entries(MEMORY_SCOPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </Select>
            </div>
            {shown.length === 0 ? <p className="mt-4 text-muted-foreground">No notes match your search.</p> : <ul className="mt-4 divide-y border-y">{shown.map((m) => <Item key={m.id} memory={m} />)}</ul>}
          </>
        )}
      </section>
    </>
  );
}

function Item({ memory }: { memory: MemoryView }) {
  const { busy, error, run } = useAction();
  const [editing, setEditing] = useState(false);
  const url = `${API}/${memory.id}`;
  const isSuggestion = memory.status === "suggested";

  if (editing) {
    return (
      <li className="py-5">
        <form className="space-y-3" onSubmit={async (event) => {
          event.preventDefault();
          if (await run("PUT", url, { text: new FormData(event.currentTarget).get("text"), confirm: isSuggestion || undefined }, undefined, "Your note has been saved.")) setEditing(false);
        }}>
          <Field id={`text-${memory.id}`} label="Note"><Textarea name="text" rows={2} required maxLength={300} defaultValue={memory.text} /></Field>
          {error && <Notice>{error}</Notice>}
          <div className="flex gap-3">
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : isSuggestion ? "Save and confirm" : "Save"}</Button>
            <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </form>
      </li>
    );
  }
  return (
    <li className="py-5">
      <p className="leading-relaxed break-words">{memory.text}</p>
      <p className="mt-1 text-sm break-words text-muted-foreground">
        {memory.scope === "business" ? `About ${memory.business}` : MEMORY_SCOPES[memory.scope]}. {memory.origin}.{" "}
        {memory.conversation && <Link href={memory.conversation} className="text-primary underline">Open conversation</Link>}
      </p>
      {error && <div className="mt-3"><Notice>{error}</Notice></div>}
      <div className="mt-3 flex flex-wrap gap-3">
        {isSuggestion && <Button disabled={busy} onClick={() => run("PUT", url, { confirm: true }, undefined, "Confirmed. Your AI team will remember this.")}>Confirm</Button>}
        <Button variant="outline" disabled={busy} onClick={() => setEditing(true)}>Edit</Button>
        <ConfirmDeleteItem url={url} title="Delete this note?" description="Your AI team will no longer use it. Plans that already used it do not change." />
      </div>
    </li>
  );
}
