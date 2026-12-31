"use client";

import type { FormEvent } from "react";
import { Disclosure } from "@/components/disclosure";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";

export function QuestionForm({ workspaceId, initial, advisers }: { workspaceId: string; initial: string; advisers: [string, string][] }) {
  const { busy, error, run } = useAction();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(
      "POST",
      `/api/v1/workspaces/${workspaceId}/boardroom`,
      { question: form.get("question"), research: form.has("research"), ...(form.has("advisers") && { advisers: form.getAll("advisers") }) },
      (data) => (data?.id ? `/w/${workspaceId}/boardroom/${data.id}` : null),
    );
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <h2 className="text-xl font-semibold">Start a new debate</h2>
      <Field id="question" label="What decision are you considering?" hint="For example: should I buy washing machines or work with existing laundries?">
        <Textarea name="question" rows={3} required minLength={10} maxLength={500} defaultValue={initial} />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="research" className="size-4 accent-primary" /> Search the web for evidence before the debate
      </label>
      <Disclosure summary="Choose the advisers yourself" className="text-sm">
        <fieldset className="pt-1 pb-2">
          <legend className="text-muted-foreground">Select two or three. Without a selection, the Project Manager chooses. The Critic always takes part.</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {advisers.map(([id, name]) => (
              <label key={id} className="flex items-center gap-2"><input type="checkbox" name="advisers" value={id} className="size-4 accent-primary" />{name}</label>
            ))}
          </div>
        </fieldset>
      </Disclosure>
      {error && <Notice>{error}</Notice>}
      <Button type="submit" disabled={busy}>{busy ? "Starting…" : "Start debate"}</Button>
    </form>
  );
}
