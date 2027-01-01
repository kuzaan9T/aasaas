"use client";

import { type FormEvent, useState } from "react";
import type { Extraction } from "@/agents/agents";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";
import { useUnsaved } from "@/components/use-unsaved";
import { COST_TYPES, type CostType } from "@/lib/finance";
import { INFORMATION_KINDS } from "@/lib/information-schema";

type Props = {
  workspaceId: string;
  currency: string;
  /** What the AI read in a document. The founder can correct it before saving. */
  document?: { id: string; name: string; extracted: Extraction };
};

export function InformationForm({ workspaceId, currency, document }: Props) {
  const found = document?.extracted;
  const { busy, error, fields, run } = useAction();
  const [saved, setSaved] = useState(false);
  const [changed, setChanged] = useState(false);
  useUnsaved(changed && !busy);
  const [costs, setCosts] = useState(found?.costs.map((c) => ({ ...c, amount: c.amount.toFixed(2) })) ?? []);
  const change = (index: number, value: Partial<(typeof costs)[number]>) =>
    setCosts(costs.map((c, i) => (i === index ? { ...c, ...value } : c)));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { kind, title, details } = Object.fromEntries(new FormData(form));
    setSaved(false);
    const base = `/w/${workspaceId}`;
    const body = { kind, title, details, costs, documentId: document?.id ?? null };
    const ok = await run("POST", `/api/v1/workspaces/${workspaceId}/information`, body, (data) =>
      data?.runId ? `${base}/plan` : document ? `${base}/updates` : null,
    );
    if (!ok) return;
    form.reset();
    setChanged(false);
    setCosts([]);
    setSaved(true);
  }

  return (
    <form onSubmit={submit} onInput={() => { setChanged(true); setSaved(false); }} className="mt-5 space-y-5">
      {document && <Notice tone="success">The form has been filled in from “{document.name}”. Please review every value before saving.</Notice>}
      {found?.currency && found.currency.toUpperCase() !== currency && (
        <Notice>This document uses {found.currency}, but your business uses {currency}. Please convert the amounts before saving.</Notice>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="kind" label="Type of information">
          <Select name="kind" defaultValue={found?.kind ?? "quotation"}>
            {Object.entries(INFORMATION_KINDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </Field>
        <Field id="title" label="Title" error={fields.title}>
          <Input name="title" required minLength={3} maxLength={150} defaultValue={found?.title} />
        </Field>
      </div>
      <Field id="details" label="Details" hint="Describe it in at least 10 characters, or add a confirmed amount below." error={fields.details}>
        <Textarea name="details" rows={4} maxLength={3000} defaultValue={found?.details} />
      </Field>
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Confirmed amounts in {currency}</legend>
        <p className="text-sm text-muted-foreground">To replace an estimate, use the same name as the cost in your finances.</p>
        {costs.map((cost, i) => (
          <div key={i} className="grid gap-3 border-t pt-3 sm:grid-cols-[1fr_14rem_8rem_auto]">
            <Input aria-label={`Amount ${i + 1} name`} value={cost.label} onChange={(e) => change(i, { label: e.target.value })} />
            <Select aria-label={`Amount ${i + 1} type`} value={cost.type} onChange={(e) => change(i, { type: e.target.value as CostType })}>
              {Object.entries(COST_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
            <Input aria-label={`Amount ${i + 1}`} inputMode="decimal" value={cost.amount} onChange={(e) => change(i, { amount: e.target.value })} />
            <Button type="button" variant="outline" onClick={() => setCosts(costs.filter((_, at) => at !== i))}>Remove</Button>
          </div>
        ))}
        {fields.costs && <p className="text-sm text-destructive">{fields.costs}</p>}
        <Button type="button" variant="outline" onClick={() => setCosts([...costs, { label: "", type: "startup", amount: "" }])}>Add an amount</Button>
      </fieldset>
      {error && <Notice>{fields.title ? "Title: " : fields.details ? "Details: " : fields.costs ? "Confirmed amounts: " : ""}{error}</Notice>}
      {saved && <Notice tone="success">Your information has been saved.</Notice>}
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save information"}</Button>
    </form>
  );
}
