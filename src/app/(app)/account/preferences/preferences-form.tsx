"use client";

import { type FormEvent, useState } from "react";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";
import { ANSWER_LENGTH, ARRANGEMENT, EXPERIENCE, EXPLANATION, GOALS, type Preferences, RESOURCES, RISK, SKILLS } from "@/lib/founder-schema";
import { CURRENCIES } from "@/lib/workspace-schema";

const URL = "/api/v1/account/preferences";

export function PreferencesForm({ initial, currency }: { initial: Preferences; currency: string }) {
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const several = (name: string) => [...form.getAll(name), ...String(form.get(`${name}Other`) ?? "").split(",")].map((s) => String(s).trim()).filter(Boolean);
    setSaved(false);
    setSaved(
      await run("PUT", URL, {
        ...Object.fromEntries(form),
        enabled: form.has("enabled"),
        skills: several("skills"),
        resources: several("resources"),
        goals: several("goals"),
      }),
    );
  }

  return (
    <form onSubmit={save} onChange={() => setSaved(false)} className="space-y-12">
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
          <Button type="button" variant="ghost" disabled={busy} onClick={() => run("DELETE", URL)}>Clear all</Button>
        </div>
      </div>
    </form>
  );
}

const pill = "flex cursor-pointer items-center rounded-full border border-input bg-card px-4 py-2 text-sm has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring";

/** One answer, or none. */
function Choice({ name, label, options, value, hint }: { name: string; label: string; options: Record<string, string>; value: string; hint?: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {[["", "Not specified"], ...Object.entries(options)].map(([key, text]) => (
          <label key={key} className={pill}><input type="radio" name={name} value={key} defaultChecked={value === key} className="sr-only" />{text}</label>
        ))}
      </div>
    </fieldset>
  );
}

/** Any number of answers, with room for the user's own. */
function Several({ name, label, options, values }: { name: string; label: string; options: string[]; values: string[] }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((text) => (
          <label key={text} className={pill}><input type="checkbox" name={name} value={text} defaultChecked={values.includes(text)} className="sr-only" />{text}</label>
        ))}
      </div>
      <div className="mt-3">
        <Field id={`${name}Other`} label={`Other ${label.toLowerCase().replace("what you want to achieve", "goals")}, separated by commas`}>
          <Input name={`${name}Other`} defaultValue={values.filter((v) => !options.includes(v)).join(", ")} maxLength={300} />
        </Field>
      </div>
    </fieldset>
  );
}
