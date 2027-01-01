import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { getFounder } from "@/lib/founder";
import { requireUserPage } from "@/lib/session";
import { NewBusiness } from "./new-business";

export const metadata: Metadata = { title: "Add a business" };

export default async function NewWorkspacePage() {
  const user = await requireUserPage();
  const { profile, preferences } = await getFounder(user.id);
  const currency = profile.currency || "USD";
  // What the founder told us before is filled in, so nobody answers the same question twice.
  const known = { city: profile.city, country: profile.country, currency, budget: preferences.capitalCurrency === currency ? preferences.capital : "" };
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Add a business">Your idea and a name are enough to begin.</PageTitle>
      <NewBusiness userId={user.id} known={known} />
    </div>
  );
}
