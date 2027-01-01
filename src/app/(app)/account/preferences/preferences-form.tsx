"use client";

import { type FormEvent, useState } from "react";
import { Choice, Several, chosen } from "@/components/choices";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";
import { useUnsaved } from "@/components/use-unsaved";
import { ANSWER_LENGTH, ARRANGEMENT, EXPERIENCE, EXPLANATION, GOALS, NO_PREFERENCES, type Preferences, RESOURCES, RISK, SKILLS } from "@/lib/founder-schema";
import { CURRENCIES } from "@/lib/workspace-schema";

const URL = "/api/v1/account/preferences";

export function PreferencesForm({ saved: preferences, currency }: { saved: Preferences; currency: string }) {
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);
  const [changed, setChanged] = useState(false);
  useUnsaved(changed && !busy);
  // The form keeps what the user typed after saving. Only "Clear all" draws it again, empty.
  const [{ initial, round }, setForm] = useState({ initial: preferences, round: 0 });

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaved(false);
    const done = await run("PUT", URL, {
      ...Object.fromEntries(form),
      enabled: form.has("enabled"),
      skills: chosen(form, "skills"),
      resources: chosen(form, "resources"),
      goals: chosen(form, "goals"),
    });
    setSaved(done);
    if (done) setChanged(false);
  }

  async function clear() {
    setSaved(false);
    if (!(await run("DELETE", URL, undefined, undefined, "Your preferences have been cleared."))) return;
    setForm({ initial: NO_PREFERENCES, round: round + 1 });
    setChanged(false);
  }

  return (
    <form key={round} onSubmit={save} onChange={() => { setSaved(false); setChanged(true); }} className="space-y-12">
      <label className="flex items-start gap-3 rounded-lg border bg-card p-4">
        <input type="checkbox" name="enabled" defaultChecked={initial.enabled} className="mt-1 size-4 accent-primary" />
        <span>
          <span className="font-medium">Use my preferences in AI advice</span>
          <span className="block text-sm text-muted-foreground">They are sent to our AI provider with your next plan or debate. Your approved plans do not change.</span>
        </span>
      </label>

      <fieldset className="space-y-6">
        <legend className="mb-5 text-xl font-semibold">Your situation</legend>
        <Choice name="experience" label="Business experience" options={EXPERIENCE} value={initial.experience} />
        <Choice name="arrangement" label="How you work" options={ARRANGEMENT} value={initial.arrangement} />
        <div className="grid gap-5 sm:grid-cols-[1fr_7rem_1fr]">
          <Field id="capital" label="Available capital"><Input name="capital" inputMode="decimal" defaultValue={initial.capital} /></Field>
          <Field id="capitalCurrency" label="Currency">
            <Select name="capitalCurrency" defaultValue={initial.capital ? initial.capitalCurrency : currency}>{CURRENCIES.map((code) => <option key={code}>{code}</option>)}</Select>
          </Field>
          <Field id="hoursPerWeek" label="Hours per week"><Input name="hoursPerWeek" type="number" min={1} max={120} defaultValue={initial.hoursPerWeek} /></Field>
        </div>
        <p className="text-sm text-muted-foreground">The capital is background information. A plan may only spend the budget of its own business.</p>
        <Several name="skills" label="Skills" options={SKILLS} values={initial.skills} />
        <Several name="resources" label="Available resources" options={RESOURCES} values={initial.resources} />
      </fieldset>

      <fieldset className="space-y-6">
        <legend className="mb-5 text-xl font-semibold">Your goals</legend>
        <Several name="goals" label="What you want to achieve" options={GOALS} values={initial.goals} />
        <Choice name="risk" label="Risk tolerance" options={RISK} value={initial.risk} hint="This changes what the agents recommend. They always show every risk they find." />
      </fieldset>

      <fieldset className="space-y-6">
        <legend className="mb-5 text-xl font-semibold">How the agents write</legend>
        <Choice name="answerLength" label="Length" options={ANSWER_LENGTH} value={initial.answerLength} />
        <Choice name="explanation" label="Explanations" options={EXPLANATION} value={initial.explanation} />
        <Field id="instructions" label="Additional instructions" hint="For example: always mention options without a loan. Up to 500 characters.">
          <Textarea name="instructions" rows={3} maxLength={500} defaultValue={initial.instructions} />
        </Field>
      </fieldset>

      <div className="space-y-4">
        {error && <Notice>{error}</Notice>}
        {saved && <Notice tone="success">Your preferences have been saved. They will be used for your next plan or Boardroom session.</Notice>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save preferences"}</Button>
          <Button type="button" variant="ghost" disabled={busy} onClick={clear}>Clear all</Button>
        </div>
      </div>
    </form>
  );
}
