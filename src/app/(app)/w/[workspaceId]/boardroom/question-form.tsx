"use client";

import type { FormEvent } from "react";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";

export function QuestionForm({ workspaceId }: { workspaceId: string }) {
  const { busy, error, run } = useAction();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(
      "POST",
      `/api/v1/workspaces/${workspaceId}/boardroom`,
      { question: form.get("question"), research: form.has("research") },
      (data) => (data?.id ? `/w/${workspaceId}/boardroom/${data.id}` : null),
    );
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <h2 className="text-xl font-semibold">Start a new debate</h2>
      <Field id="question" label="What decision are you considering?" hint="For example: should I buy washing machines or work with existing laundries?">
        <Textarea name="question" rows={3} required minLength={10} maxLength={500} />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="research" className="size-4 accent-primary" /> Search the web for evidence before the debate
      </label>
      {error && <Notice>{error}</Notice>}
      <Button type="submit" disabled={busy}>{busy ? "Starting…" : "Start debate"}</Button>
    </form>
  );
}
