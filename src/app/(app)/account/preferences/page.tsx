import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { getFounder } from "@/lib/founder";
import { requireUserPage } from "@/lib/session";
import { PreferencesForm } from "./preferences-form";

export const metadata: Metadata = { title: "Founder preferences" };

export default async function PreferencesPage() {
  const user = await requireUserPage();
  const { preferences, profile } = await getFounder(user.id);
  return (
    <div className="max-w-2xl">
      <PageTitle title="Founder preferences">
        Your AI team fits its advice to you. Everything is optional. Information about a business always counts more than these preferences.
      </PageTitle>
      <PreferencesForm key={JSON.stringify(preferences)} initial={preferences} currency={profile.currency || "USD"} />
    </div>
  );
}
