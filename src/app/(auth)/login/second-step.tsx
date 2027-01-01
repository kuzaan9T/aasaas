"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, authMessage } from "@/lib/auth-client";

/** The second step of a login: a code from the user's phone, or one of the saved backup codes. */
export function SecondStep({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const [withBackup, setWithBackup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), [withBackup]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const code = String(form.get("code")).trim();
    const trustDevice = form.has("trust");
    setBusy(true);
    setError(undefined);
    const result = await (withBackup
      ? authClient.twoFactor.verifyBackupCode({ code, trustDevice })
      : authClient.twoFactor.verifyTotp({ code: code.replaceAll(" ", ""), trustDevice })
    ).catch(() => ({ error: {} }));
    if (!result.error) return onDone(); // stays busy until the next page is there
    setBusy(false);
    setError(authMessage(result.error, "The code could not be checked. Please try again."));
  }

  return (
    <form method="post" onSubmit={submit} className="space-y-5">
      <h2 className="text-xl font-semibold">Confirm that it is you</h2>
      <Field key={String(withBackup)} id="code" label={withBackup ? "Backup code" : "Six-digit code"} hint={withBackup ? "Each backup code works once." : "Open the authenticator app on your phone and enter the code for Aasaas."}>
        <Input ref={input} name="code" required maxLength={20} autoComplete={withBackup ? "off" : "one-time-code"} inputMode={withBackup ? "text" : "numeric"} autoCapitalize="off" spellCheck={false} />
      </Field>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="trust" className="mt-0.5 size-4 accent-primary" />
        Do not ask for a code on this device for 30 days
      </label>
      {error && <Notice>{error}</Notice>}
      <Button type="submit" disabled={busy} className="w-full">{busy ? "Please wait…" : "Confirm"}</Button>
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 text-sm">
        <button type="button" className="cursor-pointer text-primary underline" onClick={() => { setWithBackup(!withBackup); setError(undefined); }}>
          {withBackup ? "Use the authenticator app" : "Use a backup code"}
        </button>
        <button type="button" className="cursor-pointer text-primary underline" onClick={onBack}>Back to login</button>
      </div>
    </form>
  );
}
