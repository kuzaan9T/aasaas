import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { PageTitle } from "@/components/page-title";
import { Button } from "@/components/ui/button";
import { getAuth } from "@/lib/auth";
import { describeDevice } from "@/lib/device";
import { getGoogleKeys } from "@/lib/env";
import { formatTime } from "@/lib/format-date";
import { getFounder } from "@/lib/founder";
import { listDevices, requireUserPage } from "@/lib/session";
import { DeleteAccount, EmailForm, GoogleConnection, LogOutDevice, LogOutOthers, PasswordForm } from "./security-forms";
import { TwoStepLogin } from "./two-step";

export const metadata: Metadata = { title: "Security" };

const link = "font-medium text-primary underline";

export default async function SecurityPage() {
  const user = await requireUserPage();
  const requestHeaders = await headers();
  const { api } = getAuth();
  const [accounts, sessions, current, { profile }] = await Promise.all([
    api.listUserAccounts({ headers: requestHeaders }),
    listDevices(user.id),
    api.getSession({ headers: requestHeaders }),
    getFounder(user.id),
  ]);
  const withPassword = accounts.some((a) => a.providerId === "credential");
  const google = accounts.find((a) => a.providerId === "google");
  const devices = [...sessions].sort((a, b) => Number(b.id === current?.session.id) - Number(a.id === current?.session.id) || b.updatedAt.getTime() - a.updatedAt.getTime());
  return (
    <div className="max-w-2xl space-y-14">
      <PageTitle title="Security">Your login, your devices and your data.</PageTitle>
      <Section title="Email address">
        <p className="break-words">{user.email} <span className="text-sm text-muted-foreground">{user.emailVerified ? "Confirmed" : "Not confirmed"}</span></p>
        <EmailForm />
      </Section>
      <Section title="Password">
        {withPassword ? (
          <PasswordForm />
        ) : (
          <p className="text-muted-foreground">You log in with Google, so this account has no password. To add one, log out and use <Link href="/forgot-password" className={link}>Forgot your password</Link>.</p>
        )}
      </Section>
      <Section title="Two-step login">
        {withPassword ? (
          <TwoStepLogin enabled={Boolean(user.twoFactorEnabled)} />
        ) : (
          <p className="text-muted-foreground">You log in with Google. Two-step verification for this login is part of your Google account.</p>
        )}
      </Section>
      {(google || getGoogleKeys()) && (
        <Section title="Google">
          <GoogleConnection accountId={google?.id} removable={withPassword} />
        </Section>
      )}
      <Section title="Devices">
        <p className="text-muted-foreground">These devices are logged in to your account. Log out any device you do not recognise, then change your password.</p>
        <ul className="divide-y border-y">
          {devices.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0">
                <p className="font-medium">{describeDevice(s.userAgent)}{s.id === current?.session.id && <span className="ml-2 text-sm font-normal text-primary">This device</span>}</p>
                <p className="text-sm break-words text-muted-foreground">Logged in {formatTime(s.createdAt, profile.timeZone)}{s.ipAddress && `, from ${s.ipAddress}`}</p>
              </div>
              {s.id !== current?.session.id && <LogOutDevice id={s.id} />}
            </li>
          ))}
        </ul>
        {devices.length > 1 && <LogOutOthers />}
      </Section>
      <Section title="Your data">
        <p className="text-muted-foreground">Download everything you stored in Aasaas as one file, or read how we use it in the <Link href="/privacy" className={link}>Privacy Policy</Link>. You control what the agents know about you under <Link href="/account/preferences" className={link}>AI preferences</Link>.</p>
        <Button asChild variant="outline"><a href="/api/v1/account/export" download>Download my data</a></Button>
      </Section>
      <Section title="Delete account">
        <DeleteAccount withPassword={withPassword} />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
