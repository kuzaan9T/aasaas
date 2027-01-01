import type { Metadata } from "next";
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
      <h1 className="mb-6 text-lg font-semibold">Add a business</h1>
      <NewBusiness userId={user.id} known={known} />
    </div>
  );
}
