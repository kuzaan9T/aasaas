"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { encode } from "uqr";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, authMessage } from "@/lib/auth-client";

const FAILED = "This could not be changed. Please try again.";

/** Switches two-step login on and off. Every change asks for the password again. */
export function TwoStepLogin({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [setup, setSetup] = useState<{ uri: string; codes: string[] }>();
  const [codes, setCodes] = useState<string[]>();

  /** Runs one request and shows its error. Returns its answer, or nothing when it failed. */
  async function ask<T>(request: Promise<{ data: T | null; error: { code?: string; status?: number } | null }>) {
    setBusy(true);
    setError(undefined);
    const result = await request.catch(() => ({ data: null, error: {} }));
    setBusy(false);
    if (result.error) setError(authMessage(result.error, FAILED));
    return result.error ? null : result.data;
  }

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = await ask(authClient.twoFactor.enable({ password: read(event, "password") }));
    if (data && "totpURI" in data) setSetup({ uri: data.totpURI, codes: data.backupCodes });
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!setup || !(await ask(authClient.twoFactor.verifyTotp({ code: read(event, "code").replaceAll(" ", "") })))) return;
    setCodes(setup.codes);
    setSetup(undefined);
    router.refresh();
  }

  async function change(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = read(event, "password");
    const form = event.currentTarget;
    if ((event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "off") {
      if (!(await ask(authClient.twoFactor.disable({ password })))) return;
      setCodes(undefined);
      router.refresh();
    } else {
      const data = await ask(authClient.twoFactor.generateBackupCodes({ password }));
      if (data) setCodes(data.backupCodes);
    }
    form.reset();
  }

  if (setup) {
    const key = new URL(setup.uri).searchParams.get("secret") ?? "";
    return (
      <form method="post" onSubmit={confirm} className="space-y-5 rounded-lg border bg-card p-5">
        <p><span className="font-semibold">1. Add Aasaas to your authenticator app.</span> Scan this picture with the app. If the app is on this device, <a href={setup.uri} className="font-medium text-primary underline">open it here</a>.</p>
        <QrCode text={setup.uri} />
        <p className="text-sm text-muted-foreground">You can also enter this key by hand: <code className="font-semibold break-all text-foreground">{key.match(/.{1,4}/g)?.join(" ")}</code></p>
        <Field id="two-step-code" label="2. Enter the six-digit code that the app shows">
          <Input name="code" required maxLength={10} inputMode="numeric" autoComplete="one-time-code" className="max-w-48" />
        </Field>
        {error && <Notice>{error}</Notice>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy}>{busy ? "Please wait…" : "Switch on"}</Button>
          <Button type="button" variant="ghost" onClick={() => { setSetup(undefined); setError(undefined); }}>Cancel</Button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">
        {enabled
          ? "On. After your password, you also enter a code from your phone. Logging in with Google uses the protection of your Google account instead."
          : "Off. When it is on, you also need a code from an authenticator app on your phone, such as Google Authenticator. Someone who knows your password still cannot log in with it."}
      </p>
      {codes && <BackupCodes codes={codes} />}
      <form method="post" onSubmit={enabled ? change : start} className="space-y-4">
        <Field id="two-step-password" label="Your password">
          <Input name="password" type="password" autoComplete="current-password" required maxLength={128} />
        </Field>
        {error && <Notice>{error}</Notice>}
        {enabled ? (
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="outline" disabled={busy} value="codes">Create new backup codes</Button>
            <Button type="submit" variant="ghost" disabled={busy} value="off">Switch off two-step login</Button>
          </div>
        ) : (
          <Button type="submit" variant="outline" disabled={busy}>{busy ? "Please wait…" : "Set up two-step login"}</Button>
        )}
      </form>
    </div>
  );
}

const read = (event: FormEvent<HTMLFormElement>, name: string) => String(new FormData(event.currentTarget).get(name));

function BackupCodes({ codes }: { codes: string[] }) {
  return (
    <section aria-label="Backup codes" className="space-y-4 rounded-lg border border-brand bg-card p-5">
      <p><span className="font-semibold">Save these backup codes now.</span> Each one replaces your phone once, for example when it is lost. We cannot show them again. Without your phone and these codes, you cannot log in with your password.</p>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-1 font-mono">{codes.map((code) => <li key={code}>{code}</li>)}</ul>
      <Button asChild><a download="aasaas-backup-codes.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(`Aasaas backup codes. Each code works once.\n\n${codes.join("\n")}\n`)}`}>Download backup codes</a></Button>
    </section>
  );
}

/** Drawn in this browser, so the secret inside is never sent to another service. */
function QrCode({ text }: { text: string }) {
  const { size, data } = encode(text, { ecc: "M", border: 3 });
  const path = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))).join("");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label="QR code for your authenticator app" shapeRendering="crispEdges" className="size-52 rounded-md bg-white">
      <path d={path} fill="#000" />
    </svg>
  );
}
