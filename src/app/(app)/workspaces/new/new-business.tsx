"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { showMessage } from "@/components/messages";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { DetailFields, IdeaFields, MoneyFields } from "@/components/workspace-form";
import { callApi } from "@/lib/api-client";
import { clearDraft, clearForm, readDraft, readForm, saveForm } from "@/lib/draft";
import { readIdea } from "@/lib/read-idea";
import { type WorkspaceInput, workspaceSchema } from "@/lib/workspace-schema";

const EMPTY: WorkspaceInput = {
  name: "", idea: "", stage: "idea", industry: "", country: "", city: "", currency: "USD", budget: "", targetCustomers: "", goals: "", constraints: "",
};
const DETAILS = ["stage", "industry", "targetCustomers", "goals", "constraints"] as const;

type Known = Pick<WorkspaceInput, "city" | "country" | "currency" | "budget">;

/** Adds a business on one page. Only the idea and a name are required. Saving starts no AI work. */
export function NewBusiness({ userId, known }: { userId: string; known: Known }) {
  const router = useRouter();
  const form = useForm<WorkspaceInput>({ resolver: zodResolver(workspaceSchema), defaultValues: { ...EMPTY, ...known } });
  const [found, setFound] = useState(false);
  const [restored, setRestored] = useState(false);
  const [error, setError] = useState<string>();
  const { isSubmitting, errors } = form.formState;

  /** Takes the city and the budget from the description, but never replaces what the founder typed. */
  function readDetails() {
    const { city, budget, currency } = readIdea(form.getValues("idea"));
    const untouched = (name: keyof Known) => form.getValues(name) === known[name];
    if (city && untouched("city")) form.setValue("city", city);
    if (budget && untouched("budget")) {
      form.setValue("budget", budget);
      if (currency) form.setValue("currency", currency);
    }
    if (city || budget) setFound(true);
  }

  useEffect(() => {
    const unfinished = readForm(userId) as WorkspaceInput | null;
    // The idea a visitor wrote on the home page before logging in.
    const idea = readDraft();
    // Afterwards, because the first drawing must be the same as on the server, which cannot see this tab.
    queueMicrotask(() => {
      if (unfinished && (!idea || idea === unfinished.idea)) {
        form.reset({ ...EMPTY, ...unfinished });
        setRestored(true);
      } else if (idea) {
        form.setValue("idea", idea);
        readDetails();
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);

  function startOver() {
    clearForm();
    form.reset({ ...EMPTY, ...known });
    setRestored(false);
    setFound(false);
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
    for (const [name, messages] of Object.entries(result.fields ?? {})) form.setError(name as keyof WorkspaceInput, { message: messages[0] });
    setError(result.error);
  }

  const filled = found ? "We filled in what we found in your description. Please check it." : known.city || known.country || known.budget ? "We filled in what you told us in your profile. Please change what is different for this business." : undefined;

  return (
    <form
      noValidate
      // Keeps what is filled in, so a reload, a wrong click or a new login loses nothing.
      onChange={() => saveForm(userId, form.getValues())}
      onBlur={(event) => (event.target as HTMLElement).id === "idea" && readDetails()}
      onSubmit={form.handleSubmit(save)}
      className="space-y-5"
    >
      {restored && (
        <p className="border-l-4 border-brand pl-4 text-sm">
          We kept what you entered earlier. <button type="button" onClick={startOver} className="cursor-pointer font-medium text-primary underline">Start over</button>
        </p>
      )}
      <IdeaFields form={form} />
      {filled && <p className="text-sm text-muted-foreground">{filled}</p>}
      <MoneyFields form={form} />
      <details open={DETAILS.some((name) => errors[name]) || undefined} className="border-y py-2">
        <summary className="min-h-11 cursor-pointer py-2.5 font-medium text-primary">More details (optional)</summary>
        <div className="space-y-5 py-4"><DetailFields form={form} /></div>
      </details>
      {error && <Notice>{error}</Notice>}
      <div>
        <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">{isSubmitting ? "Saving…" : "Create business"}</Button>
        <p className="mt-3 text-sm text-muted-foreground">Research begins only when you start it. Anything you leave empty can be added later.</p>
      </div>
    </form>
  );
}
