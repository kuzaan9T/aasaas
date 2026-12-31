"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "./field";
import { Notice } from "./notice";

const FIELDS = {
  name: { label: "Your name", type: "text", autoComplete: "name" },
  email: { label: "Email", type: "email", autoComplete: "email" },
  password: { label: "Password", type: "password", autoComplete: "current-password" },
  newPassword: { label: "New password", type: "password", autoComplete: "new-password", hint: "Use at least 10 characters." },
} as const;

type FieldName = keyof typeof FIELDS;
type Props = {
  fields: FieldName[];
  submitLabel: string;
  /** Returns an error message, or nothing when it worked. */
  onSubmit: (values: Record<FieldName, string>) => Promise<string | undefined>;
};

/** Shared by the login, registration and password pages. */
export function AuthForm({ fields, submitLabel, onSubmit }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<FieldName, string>;
    setBusy(true);
    setError(undefined);
    setError(await onSubmit(values).catch(() => "We could not connect to Aasaas. Please check your connection and try again."));
    setBusy(false);
  }

  return (
    // "post" matters when a slow phone submits before the JavaScript is ready: the
    // browser would otherwise put the password in the address.
    <form method="post" onSubmit={submit} className="space-y-5">
      {fields.map((name) => {
        const { label, type, autoComplete, ...rest } = FIELDS[name];
        return (
          <Field key={name} id={name} label={label} hint={"hint" in rest ? rest.hint : undefined}>
            <Input
              name={name}
              type={type}
              autoComplete={autoComplete}
              required
              minLength={name === "newPassword" ? 10 : undefined}
              maxLength={128}
            />
          </Field>
        );
      })}
      {error && <Notice>{error}</Notice>}
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? "Please wait…" : submitLabel}
      </Button>
    </form>
  );
}
