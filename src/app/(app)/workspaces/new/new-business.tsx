"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { showMessage } from "@/components/messages";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { DetailFields, IdeaFields, MoneyFields } from "@/components/workspace-form";
import { callApi } from "@/lib/api-client";
import { clearDraft, clearForm, readDraft, readForm, saveForm } from "@/lib/draft";
import { formatMoney, parseMoney } from "@/lib/money";
import { readIdea } from "@/lib/read-idea";
import { STAGES, type WorkspaceInput, workspaceSchema } from "@/lib/workspace-schema";

type Name = keyof WorkspaceInput;

const EMPTY: WorkspaceInput = {
  name: "", idea: "", stage: "idea", industry: "", country: "", city: "", currency: "USD", budget: "", targetCustomers: "", goals: "", constraints: "",
};

const STEPS: { title: string; help: string; fields: Name[]; Fields: typeof IdeaFields }[] = [
  { title: "Your idea", help: "Describe what you plan to offer and to whom, in your own words.", fields: ["name", "idea", "stage"], Fields: IdeaFields },
  { title: "Location and budget", help: "Leave a field empty if you are not sure. You can add it later.", fields: ["city", "country", "budget", "currency"], Fields: MoneyFields },
  { title: "Additional details", help: "These fields are optional. The team will ask for any important information that is missing.", fields: ["industry", "targetCustomers", "goals", "constraints"], Fields: DetailFields },
];
const LAST = STEPS.length; // the step after the questions shows everything once more

const LABELS: [Name, string][] = [
  ["name", "Business name"], ["idea", "Idea"], ["stage", "Stage"], ["city", "City"], ["country", "Country"], ["budget", "Startup budget"],
  ["industry", "Industry"], ["targetCustomers", "Target customers"], ["goals", "Goals"], ["constraints", "Constraints"],
];

type Known = Pick<WorkspaceInput, "city" | "country" | "currency" | "budget">;
type Unfinished = { values: WorkspaceInput; step: number };

/** Adds a business in three short steps, then shows everything before it is saved. Saving starts no AI work. */
export function NewBusiness({ userId, known }: { userId: string; known: Known }) {
  const router = useRouter();
  const form = useForm<WorkspaceInput>({ resolver: zodResolver(workspaceSchema), defaultValues: { ...EMPTY, ...known } });
  const [step, setStep] = useState(0);
  const [found, setFound] = useState(false);
  const [restored, setRestored] = useState(false);
  const [error, setError] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const { isSubmitting } = form.formState;

  useEffect(() => {
    const unfinished = readForm(userId) as Unfinished | null;
    // The idea a visitor wrote on the home page before logging in.
    const idea = readDraft();
    if (unfinished && (!idea || idea === unfinished.values.idea)) {
      form.reset({ ...EMPTY, ...unfinished.values });
      // Afterwards, because the first drawing must be the same as on the server, which cannot see this tab.
      queueMicrotask(() => {
        setStep(Math.min(Math.max(0, unfinished.step), LAST));
        setRestored(true);
      });
    } else if (idea) form.reset({ ...form.getValues(), idea });
  }, [form, userId]);

  /** Keeps what is filled in, so a reload, a wrong click or a new login loses nothing. */
  const keep = (at: number) => saveForm(userId, { values: form.getValues(), step: at });

  function startOver() {
    clearForm();
    form.reset({ ...EMPTY, ...known });
    setRestored(false);
    setStep(0);
  }

  function open(next: number) {
    keep(next);
    setStep(next);
    setError(undefined);
    // Keyboard and screen reader users continue at the top of the new step.
    requestAnimationFrame(() => heading.current?.focus());
  }

  async function next() {
    if (!(await form.trigger(STEPS[step]?.fields))) return;
    // The description is more exact than the profile, but never replaces what the founder typed in step 2.
    if (step === 0 && form.getValues("city") === known.city && form.getValues("budget") === known.budget) {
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
      clearForm();
      showMessage(`“${values.name}” has been created.`);
      router.push(`/w/${result.data.id}/plan`);
      return new Promise<void>(() => {}); // stays busy until the new page is there, so it is created only once
    }
    const wrong = Object.entries(result.fields ?? {});
    const at = STEPS.findIndex((s) => wrong.some(([name]) => s.fields.includes(name as Name)));
    if (at >= 0) open(at);
    for (const [name, messages] of wrong) form.setError(name as Name, { message: messages[0] });
    setError(result.error);
  }

  const current = STEPS[step];
  const values = form.getValues();
  const shown = (name: Name) => (name === "stage" ? STAGES[values.stage] : name === "budget" && values.budget ? formatMoney(parseMoney(values.budget) ?? 0, values.currency) : values[name]);
  const empty = LABELS.filter(([name]) => !shown(name)).map(([, label]) => label.toLowerCase());

  return (
    <form
      noValidate
      onChange={() => keep(step)}
      onSubmit={(event) => {
        event.preventDefault();
        void (step < LAST ? next() : form.handleSubmit(save)());
      }}
    >
      {restored && (
        <p className="mb-6 border-l-4 border-brand pl-4 text-sm">
          We kept what you entered earlier. <button type="button" onClick={startOver} className="cursor-pointer font-medium text-primary underline">Start over</button>
        </p>
      )}
      <p className="text-sm text-muted-foreground">Step {step + 1} of {LAST + 1}</p>
      <div aria-hidden="true" className="mt-2 flex gap-1.5">
        {[...STEPS, null].map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-secondary"}`} />)}
      </div>
      <h2 ref={heading} tabIndex={-1} className="mt-8 text-2xl font-semibold tracking-tight outline-none">{current?.title ?? "Review your business"}</h2>
      <p className="mt-1 mb-6 text-muted-foreground">
        {step === 1 && found ? "We filled in these details from your description. Please review them." : step === 1 && (known.city || known.country || known.budget) ? "We filled in what you told us in your profile. Please change what is different for this business." : (current?.help ?? "The team will use this information. Research begins only when you start it.")}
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
          {empty.length > 0 && <p className="mt-4 text-sm text-muted-foreground">Not provided: {empty.join(", ")}. You can add these later.</p>}
        </>
      )}
      {error && <div className="mt-6"><Notice>{error}</Notice></div>}
      <div className="mt-8 flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? "Saving…" : step < LAST ? "Continue" : "Create business"}</Button>
        {step > 0 && <Button type="button" size="lg" variant="outline" disabled={isSubmitting} onClick={() => open(step - 1)}>Back</Button>}
      </div>
    </form>
  );
}
