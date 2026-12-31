"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { DetailFields, IdeaFields, MoneyFields } from "@/components/workspace-form";
import { callApi } from "@/lib/api-client";
import { clearDraft, readDraft } from "@/lib/draft";
import { readIdea } from "@/lib/read-idea";
import { STAGES, type WorkspaceInput, workspaceSchema } from "@/lib/workspace-schema";

type Name = keyof WorkspaceInput;

const EMPTY: WorkspaceInput = {
  name: "", idea: "", stage: "idea", industry: "", country: "", city: "", currency: "USD", budget: "", targetCustomers: "", goals: "", constraints: "",
};

const STEPS: { title: string; help: string; fields: Name[]; Fields: typeof IdeaFields }[] = [
  { title: "Your idea", help: "Write it the way you would tell a friend.", fields: ["name", "idea", "stage"], Fields: IdeaFields },
  { title: "Place and money", help: "Leave anything empty if you are not sure yet.", fields: ["city", "country", "budget", "currency"], Fields: MoneyFields },
  { title: "Anything else", help: "All optional. The team asks about what it needs.", fields: ["industry", "targetCustomers", "goals", "constraints"], Fields: DetailFields },
];
const LAST = STEPS.length; // the step after the questions shows everything once more

const LABELS: [Name, string][] = [
  ["name", "Business name"], ["idea", "Idea"], ["stage", "Stage"], ["city", "City"], ["country", "Country"], ["budget", "Money to start"],
  ["industry", "Industry"], ["targetCustomers", "Customers"], ["goals", "Goals"], ["constraints", "Limits"],
];

/** Adds a business in three short steps, then shows everything before it is saved. Saving starts no AI work. */
export function NewBusiness() {
  const router = useRouter();
  const form = useForm<WorkspaceInput>({ resolver: zodResolver(workspaceSchema), defaultValues: EMPTY });
  const [step, setStep] = useState(0);
  const [found, setFound] = useState(false);
  const [error, setError] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const { isSubmitting } = form.formState;

  useEffect(() => {
    // The idea a visitor wrote on the home page before logging in.
    const idea = readDraft();
    if (idea) form.reset({ ...EMPTY, idea });
  }, [form]);

  function open(next: number) {
    setStep(next);
    setError(undefined);
    // Keyboard and screen reader users continue at the top of the new step.
    requestAnimationFrame(() => heading.current?.focus());
  }

  async function next() {
    if (!(await form.trigger(STEPS[step]?.fields))) return;
    if (step === 0 && !form.getValues("city") && !form.getValues("budget")) {
      const { city, budget, currency } = readIdea(form.getValues("idea"));
      if (city) form.setValue("city", city);
      if (budget) form.setValue("budget", budget);
      if (currency) form.setValue("currency", currency);
      setFound(Boolean(city || budget));
    }
    open(step + 1);
  }

  async function save(values: WorkspaceInput) {
    setError(undefined);
    const result = await callApi<{ id: string }>("POST", "/api/v1/workspaces", values);
    if (result.ok) {
      clearDraft();
      router.push(`/w/${result.data.id}/plan`);
      return;
    }
    const wrong = Object.entries(result.fields ?? {});
    const at = STEPS.findIndex((s) => wrong.some(([name]) => s.fields.includes(name as Name)));
    if (at >= 0) open(at);
    for (const [name, messages] of wrong) form.setError(name as Name, { message: messages[0] });
    setError(result.error);
  }

  const current = STEPS[step];
  const values = form.getValues();
  const shown = (name: Name) => (name === "stage" ? STAGES[values.stage] : name === "budget" && values.budget ? `${values.currency} ${values.budget}` : values[name]);
  const empty = LABELS.filter(([name]) => !shown(name)).map(([, label]) => label.toLowerCase());

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void (step < LAST ? next() : form.handleSubmit(save)());
      }}
    >
      <p className="text-sm text-muted-foreground">Step {step + 1} of {LAST + 1}</p>
      <div aria-hidden="true" className="mt-2 flex gap-1.5">
        {[...STEPS, null].map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-secondary"}`} />)}
      </div>
      <h2 ref={heading} tabIndex={-1} className="mt-8 text-2xl font-semibold tracking-tight outline-none">{current?.title ?? "Check before you save"}</h2>
      <p className="mt-1 mb-6 text-muted-foreground">
        {step === 1 && found ? "We copied this from your description. Correct it if it is wrong." : (current?.help ?? "This is everything the team will know. You start the research yourself on the next page.")}
      </p>
      {current ? (
        <div className="space-y-5"><current.Fields form={form} /></div>
      ) : (
        <>
          <dl className="divide-y border-y">
            {LABELS.filter(([name]) => shown(name)).map(([name, label]) => (
              <div key={name} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="min-w-0 break-words whitespace-pre-line">{shown(name)}</dd>
              </div>
            ))}
          </dl>
          {empty.length > 0 && <p className="mt-4 text-sm text-muted-foreground">Still empty: {empty.join(", ")}. That is fine.</p>}
        </>
      )}
      {error && <div className="mt-6"><Notice>{error}</Notice></div>}
      <div className="mt-8 flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? "Saving..." : step < LAST ? "Continue" : "Create business"}</Button>
        {step > 0 && <Button type="button" size="lg" variant="outline" disabled={isSubmitting} onClick={() => open(step - 1)}>Back</Button>}
      </div>
    </form>
  );
}
