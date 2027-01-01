"use client";

import { useState } from "react";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";

/** `postponed` is the day on which the founder chose to decide later, with the note they wrote then. */
export function DecisionForm({ workspaceId, runId, postponed }: { workspaceId: string; runId: string; postponed?: { date: string; note: string } }) {
  const { busy, error, run } = useAction();
  const [note, setNote] = useState(postponed?.note ?? "");
  const decide = (choice: string) =>
    run("POST", `/api/v1/workspaces/${workspaceId}/runs/${runId}`, { action: "decide", choice, note }, (data) =>
      data?.id && data.id !== runId ? `/w/${workspaceId}/boardroom/${data.id}` : null,
    );
  return (
    <section className="space-y-4 rounded-lg border-2 border-primary bg-card p-5">
      <div>
        <h3 className="text-xl font-semibold">Make your decision</h3>
        {postponed && <p className="mt-1 font-medium">You postponed this decision on {postponed.date}. It is still open.</p>}
        <p className="mt-1">If you approve, the next steps become tasks. If you request more research, a new session begins with a web search based on your question and note.</p>
      </div>
      <Field id="note" label="Notes or follow-up questions (optional)">
        <Textarea rows={3} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} />
      </Field>
      {error && <Notice>{error}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button disabled={busy} onClick={() => decide("approved")}>Approve</Button>
        <Button disabled={busy} variant="outline" onClick={() => decide("rejected")}>Reject</Button>
        <Button disabled={busy} variant="outline" onClick={() => decide("more_research")}>Request more research</Button>
        {!postponed && <Button disabled={busy} variant="outline" onClick={() => decide("deferred")}>Decide later</Button>}
      </div>
    </section>
  );
}
