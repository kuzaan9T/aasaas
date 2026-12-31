import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { getFounder } from "@/lib/founder";
import { requireUserPage } from "@/lib/session";
import { ThemeForm } from "./theme-form";

export const metadata: Metadata = { title: "Appearance" };

export default async function AppearancePage() {
  const { theme } = await getFounder((await requireUserPage()).id);
  return (
    <div className="max-w-2xl">
      <PageTitle title="Appearance">Choose the colours of your account. Your choice is saved and applies to every device you log in on.</PageTitle>
      <ThemeForm theme={theme} />
    </div>
  );
}
