"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Avatar } from "@/components/avatar";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";
import { authClient, authMessage } from "@/lib/auth-client";
import type { ProfileInput } from "@/lib/founder-schema";
import { CURRENCIES } from "@/lib/workspace-schema";

export function PhotoForm({ name, photoUrl }: { name: string; photoUrl: string | null }) {
  const { busy, error, run } = useAction();
  const url = "/api/v1/account/photo";
  return (
    <section aria-label="Profile photo" className="flex flex-wrap items-center gap-5">
      <Avatar name={name} photoUrl={photoUrl} large />
      <div className="space-y-2">
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <label className="cursor-pointer focus-within:ring-[3px] focus-within:ring-ring/50">
              {busy ? "Saving…" : photoUrl ? "Change photo" : "Add a photo"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={busy}
                onChange={(event) => {
                  const photo = event.target.files?.[0];
                  if (!photo) return;
                  const form = new FormData();
                  form.set("photo", photo);
                  run("POST", url, form);
                  event.target.value = "";
                }}
              />
            </label>
          </Button>
          {photoUrl && <Button variant="ghost" disabled={busy} onClick={() => run("DELETE", url)}>Remove photo</Button>}
        </div>
        <p className="text-sm text-muted-foreground">JPG, PNG or WebP, up to 5 MB.</p>
        {error && <Notice>{error}</Notice>}
      </div>
    </section>
  );
}

export function NameForm({ name }: { name: string }) {
  const router = useRouter();
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string }>();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("name")).trim();
    if (!value) return setNotice({ tone: "error", text: "Enter your name." });
    const { error } = await authClient.updateUser({ name: value });
    setNotice(error ? { tone: "error", text: authMessage(error, "Your name could not be saved. Please try again.") } : { tone: "success", text: "Your name has been saved." });
    if (!error) router.refresh();
  }

  return (
    <form method="post" onSubmit={save} className="space-y-4">
      <Field id="name" label="Your name">
        <Input name="name" defaultValue={name} autoComplete="name" required maxLength={100} />
      </Field>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <Button type="submit">Save name</Button>
    </form>
  );
}

export function ProfileForm({ initial, timeZones }: { initial: ProfileInput; timeZones: string[] }) {
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    setSaved(await run("PUT", "/api/v1/account/profile", Object.fromEntries(new FormData(event.currentTarget))));
  }

  return (
    <form onSubmit={save} onChange={() => setSaved(false)} className="space-y-5 border-t pt-8">
      <h2 className="text-lg font-semibold">About you</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="city" label="City"><Input name="city" defaultValue={initial.city} maxLength={100} /></Field>
        <Field id="country" label="Country"><Input name="country" defaultValue={initial.country} maxLength={100} autoComplete="country-name" /></Field>
      </div>
      <Field id="profession" label="Profession" hint="The agents read this, so they can build on what you know.">
        <Input name="profession" defaultValue={initial.profession} maxLength={100} />
      </Field>
      <Field id="bio" label="Short biography" hint="The agents read this too. Leave out private details.">
        <Textarea name="bio" rows={3} defaultValue={initial.bio} maxLength={500} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="timeZone" label="Time zone" hint="Used for the times shown in your account.">
          <Select name="timeZone" defaultValue={initial.timeZone}>
            <option value="">UTC</option>
            {timeZones.map((zone) => <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>)}
          </Select>
        </Field>
        <Field id="currency" label="Preferred currency" hint="Selected first for a new business. Existing amounts stay as they are.">
          <Select name="currency" defaultValue={initial.currency}>
            <option value="">No preference</option>
            {CURRENCIES.map((code) => <option key={code}>{code}</option>)}
          </Select>
        </Field>
      </div>
      {error && <Notice>{error}</Notice>}
      {saved && <Notice tone="success">Your profile has been saved.</Notice>}
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save profile"}</Button>
    </form>
  );
}
