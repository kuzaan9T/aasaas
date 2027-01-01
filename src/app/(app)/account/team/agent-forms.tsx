"use client";

import Link from "next/link";
import { type FormEvent, type ReactNode, useState } from "react";
import type { AgentId } from "@/agents/agents";
import { Disclosure } from "@/components/disclosure";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";
import { type AgentSettingInput, NO_SETTING } from "@/lib/chat-schema";
import { ANSWER_LENGTH } from "@/lib/founder-schema";

export function AgentForm({ agent, role, setting, children }: { agent: AgentId; role: string; setting: AgentSettingInput; children: ReactNode }) {
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);
  // The form keeps what the user typed after saving. Only "Restore defaults" draws it again, empty.
  const [{ initial, round }, setForm] = useState({ initial: setting, round: 0 });
  const url = `/api/v1/account/team/${agent}`;
  const changed = Object.values(setting).some(Boolean);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(await run("PUT", url, Object.fromEntries(new FormData(event.currentTarget))));
  }
  async function restore() {
    setSaved(false);
    if (await run("DELETE", url)) setForm({ initial: NO_SETTING, round: round + 1 });
  }
  return (
    <Disclosure summary={changed ? `Your settings for the ${role}` : `Adjust the ${role}`}>
      <div className="space-y-4 pt-1 pb-5">{children}</div>
      <form key={round} onSubmit={save} onChange={() => setSaved(false)} className="space-y-5 border-t pt-5 pb-3">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`name-${agent}`} label="Display name" hint="Shown in conversations. Reports and debates keep the professional title.">
            <Input name="displayName" maxLength={40} defaultValue={initial.displayName} placeholder={role} />
          </Field>
          <Field id={`length-${agent}`} label="Answers">
            <Select name="answerLength" defaultValue={initial.answerLength}>
              <option value="">As in my preferences</option>
              {Object.entries(ANSWER_LENGTH).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
          </Field>
        </div>
        <Field id={`instructions-${agent}`} label="Instructions" hint="For example: compare every price per kilogram. Rules about evidence and calculations cannot be changed.">
          <Textarea name="instructions" rows={3} maxLength={500} defaultValue={initial.instructions} />
        </Field>
        {error && <Notice>{error}</Notice>}
        {saved && <Notice tone="success">Saved. The next work of this specialist follows these settings.</Notice>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
          {changed && <Button type="button" variant="ghost" disabled={busy} onClick={restore}>Restore defaults</Button>}
        </div>
      </form>
    </Disclosure>
  );
}

/** A conversation is always about one business. */
export function StartConversation({ agent, name, businesses }: { agent: AgentId; name: string; businesses: { id: string; name: string }[] }) {
  const [business, setBusiness] = useState(businesses[0]?.id);
  if (!business) return <p className="text-sm text-muted-foreground">Add a business to start a conversation.</p>;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button asChild variant="outline"><Link href={`/w/${business}/conversations/new?agent=${agent}`} aria-label={`Start a conversation with ${name}`}>Start a conversation</Link></Button>
      {businesses.length > 1 && (
        <Select aria-label={`Business for the conversation with ${name}`} className="w-auto max-w-full" value={business} onChange={(event) => setBusiness(event.target.value)}>
          {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </Select>
      )}
    </div>
  );
}
