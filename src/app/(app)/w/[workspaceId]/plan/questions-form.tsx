"use client";

import type { FormEvent } from "react";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";

export function QuestionsForm({ url, questions }: { url: string; questions: string[] }) {
  const { busy, error, run } = useAction();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run("POST", url, { action: "answer", answers: new FormData(event.currentTarget).getAll("answer") });
  }
  return (
    <form onSubmit={submit} className="space-y-5 rounded-md border-2 border-primary bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">A few questions before we begin</h2>
        <p className="mt-1">Leave a question blank if you are not sure. The team will treat it as unknown.</p>
      </div>
      {questions.map((question, i) => (
        <Field key={i} id={`answer-${i}`} label={question}>
          <Textarea name="answer" rows={2} maxLength={1000} />
        </Field>
      ))}
      {error && <Notice>{error}</Notice>}
      <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Continue planning"}</Button>
    </form>
  );
}
