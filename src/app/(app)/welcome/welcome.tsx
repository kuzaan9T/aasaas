"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Choice, Several, chosen } from "@/components/choices";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { callApi } from "@/lib/api-client";
import { pageAfterLogin } from "@/lib/draft";
import { ANSWER_LENGTH, ARRANGEMENT, EXPERIENCE, EXPLANATION, GOALS, type Preferences, type ProfileInput, RESOURCES, RISK, SKILLS } from "@/lib/founder-schema";
import { CURRENCIES } from "@/lib/workspace-schema";

const STEPS = [
  ["About you", "This helps us show the right times and currency."],
  ["Your experience and resources", "The AI team plans with what you already have."],
  ["Your goals", "Advice that fits one founder can be wrong for another."],
  ["How the AI team answers", "You can change all of this later under Account."],
] as const;
const LISTS = ["skills", "resources", "goals"] as const;

type Props = { name: string; profile: ProfileInput; preferences: Preferences; timeZones: string[] };

/** Four optional steps. Each one is saved when the user continues, so leaving halfway loses nothing. */
export function Welcome({ name, profile: savedProfile, preferences: savedPreferences, timeZones }: Props) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState(savedProfile);
  const [preferences, setPreferences] = useState(savedPreferences);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const zone = useRef<HTMLSelectElement>(null);
  const last = step === STEPS.length - 1;

  useEffect(() => {
    // Only the browser knows where the user is. The choice stays visible, so it can be corrected.
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone.current && !zone.current.value && timeZones.includes(here)) zone.current.value = here;
  }, [step, timeZones]);

  function open(next: number) {
    setError(undefined);
    if (next >= STEPS.length) return router.push(pageAfterLogin());
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  /** Skips every question. Only the time zone is kept, because reminders would otherwise come at the wrong hour. */
  function skip() {
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!profile.timeZone && timeZones.includes(here)) void callApi("PUT", "/api/v1/account/profile", { ...profile, timeZone: here });
    open(STEPS.length);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const answers = Object.fromEntries([...form].filter(([key]) => !key.endsWith("Other")));
    const lists = Object.fromEntries(LISTS.filter((key) => form.has(`${key}Other`)).map((key) => [key, chosen(form, key)]));
    setBusy(true);
    const [url, values] = step === 0 ? ["profile", { ...profile, ...answers }] : ["preferences", { ...preferences, ...answers, ...lists, ...(last && { enabled: form.has("enabled") }) }];
    const result = await callApi("PUT", `/api/v1/account/${url}`, values);
    setBusy(false);
    if (!result.ok) return setError(Object.values(result.fields ?? {}).flat()[0] ?? result.error);
    if (step === 0) setProfile(values as ProfileInput);
    else setPreferences(values as Preferences);
    open(step + 1);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-lg font-semibold break-words">Welcome to Aasaas, {name}</h1>
        <Button asChild variant="ghost" className="-mt-2 -mr-3">
          {/* A real link, so that it also works before the page has finished loading. */}
          <Link href="/workspaces" onClick={(event) => { event.preventDefault(); skip(); }}>Skip setup</Link>
        </Button>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Step {step + 1} of {STEPS.length}</p>
      <div aria-hidden="true" className="mt-2 flex gap-1.5">
        {STEPS.map(([title], i) => <span key={title} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-secondary"}`} />)}
      </div>
      <h2 ref={heading} tabIndex={-1} className="mt-8 text-2xl font-semibold tracking-tight outline-none">{STEPS[step]?.[0]}</h2>
      <p className="mt-1 mb-6 text-muted-foreground">{STEPS[step]?.[1]} Every answer is optional.</p>
      <form key={step} method="post" onSubmit={save} className="space-y-6">
        {step === 0 && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="city" label="City"><Input name="city" defaultValue={profile.city} maxLength={100} /></Field>
              <Field id="country" label="Country"><Input name="country" defaultValue={profile.country} maxLength={100} autoComplete="country-name" /></Field>
            </div>
            <Field id="profession" label="Profession"><Input name="profession" defaultValue={profile.profession} maxLength={100} /></Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="timeZone" label="Time zone">
                <Select ref={zone} name="timeZone" defaultValue={profile.timeZone}>
                  <option value="">UTC</option>
                  {timeZones.map((z) => <option key={z} value={z}>{z.replaceAll("_", " ")}</option>)}
                </Select>
              </Field>
              <Field id="currency" label="Preferred currency">
                <Select name="currency" defaultValue={profile.currency}>
                  <option value="">No preference</option>
                  {CURRENCIES.map((code) => <option key={code}>{code}</option>)}
                </Select>
              </Field>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <Choice name="experience" label="Business experience" options={EXPERIENCE} value={preferences.experience} />
            <Choice name="arrangement" label="How you work" options={ARRANGEMENT} value={preferences.arrangement} />
            <div className="grid gap-5 sm:grid-cols-[1fr_7rem_1fr]">
              <Field id="capital" label="Available capital"><Input name="capital" inputMode="decimal" defaultValue={preferences.capital} /></Field>
              <Field id="capitalCurrency" label="Currency">
                <Select name="capitalCurrency" defaultValue={preferences.capital ? preferences.capitalCurrency : profile.currency || "USD"}>{CURRENCIES.map((code) => <option key={code}>{code}</option>)}</Select>
              </Field>
              <Field id="hoursPerWeek" label="Hours per week"><Input name="hoursPerWeek" type="number" min={1} max={120} defaultValue={preferences.hoursPerWeek} /></Field>
            </div>
            <Several name="skills" label="Skills" options={SKILLS} values={preferences.skills} />
            <Several name="resources" label="Available resources" options={RESOURCES} values={preferences.resources} />
          </>
        )}
        {step === 2 && (
          <>
            <Several name="goals" label="What you want to achieve" options={GOALS} values={preferences.goals} />
            <Choice name="risk" label="Risk tolerance" options={RISK} value={preferences.risk} hint="This changes what the agents recommend. They always show every risk they find." />
          </>
        )}
        {last && (
          <>
            <Choice name="answerLength" label="Length" options={ANSWER_LENGTH} value={preferences.answerLength} />
            <Choice name="explanation" label="Explanations" options={EXPLANATION} value={preferences.explanation} />
            <label className="flex items-start gap-3 rounded-lg border bg-card p-4">
              <input type="checkbox" name="enabled" defaultChecked={preferences.enabled} className="mt-1 size-4 accent-primary" />
              <span>
                <span className="font-medium">Use my preferences in AI advice</span>
                <span className="block text-sm text-muted-foreground">Your profession and the answers from steps 2 to 4 are sent to our AI provider when you start a plan, a debate or a conversation. Your name, email address, city and country from step 1 are not.</span>
              </span>
            </label>
          </>
        )}
        {error && <Notice>{error}</Notice>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" size="lg" disabled={busy}>{busy ? "Saving…" : last ? "Finish" : "Save and continue"}</Button>
          {!last && <Button type="button" size="lg" variant="outline" disabled={busy} onClick={() => open(step + 1)}>Skip this step</Button>}
          {step > 0 && <Button type="button" size="lg" variant="ghost" disabled={busy} onClick={() => open(step - 1)}>Back</Button>}
        </div>
      </form>
    </div>
  );
}
