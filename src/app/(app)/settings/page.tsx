import type { Metadata } from "next";
import { hasPassword, requireUserPage } from "@/lib/session";
import { DeleteAccount, NameForm, PasswordForm } from "./settings-forms";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUserPage();
  const withPassword = await hasPassword();
  return (
    <div className="max-w-sm space-y-12">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <section>
        <h2 className="mb-1 text-lg font-semibold">Profile</h2>
        <p className="mb-4 text-sm break-words text-muted-foreground">Logged in as {user.email}</p>
        <NameForm name={user.name} />
      </section>
      <section>
        <h2 className="mb-4 text-lg font-semibold">Password</h2>
        {withPassword ? (
          <PasswordForm />
        ) : (
          <p className="text-sm text-muted-foreground">You log in with Google, so this account does not have a password.</p>
        )}
      </section>
      <section className="border-t pt-8">
        <h2 className="mb-3 text-lg font-semibold">Delete account</h2>
        <DeleteAccount withPassword={withPassword} />
      </section>
    </div>
  );
}
