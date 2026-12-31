"use client";

import { useState } from "react";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";

export function DecisionForm({ workspaceId, runId }: { workspaceId: string; runId: string }) {
  const { busy, error, run } = useAction();
  const [note, setNote] = useState("");
  const decide = (choice: string) =>
    run("POST", `/api/v1/workspaces/${workspaceId}/runs/${runId}`, { action: "decide", choice, note }, (data) =>
      data?.id && data.id !== runId ? `/w/${workspaceId}/boardroom/${data.id}` : null,
    );
  return (
    <section className="space-y-4 rounded-lg border-2 border-primary bg-card p-5">
      <div>
        <h3 className="text-xl font-semibold">You decide</h3>
        <p className="mt-1">Approving turns the next steps into tasks. Asking for more research starts a new session that first searches the web and uses your note.</p>
      </div>
      <Field id="note" label="Note, follow-up question or new information (optional)">
        <Textarea rows={3} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} />
      </Field>
      {error && <Notice>{error}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button disabled={busy} onClick={() => decide("approved")}>Approve</Button>
        <Button disabled={busy} variant="outline" onClick={() => decide("rejected")}>Reject</Button>
        <Button disabled={busy} variant="outline" onClick={() => decide("more_research")}>Research more</Button>
        <Button disabled={busy} variant="outline" onClick={() => decide("deferred")}>Decide later</Button>
      </div>
    </section>
  );
}
