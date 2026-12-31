import type { Metadata } from "next";
import { getFounder } from "@/lib/founder";
import { requireUserPage } from "@/lib/session";
import { NewBusiness } from "./new-business";

export const metadata: Metadata = { title: "Add a business" };

export default async function NewWorkspacePage() {
  const { profile } = await getFounder((await requireUserPage()).id);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-lg font-semibold">Add a business</h1>
      <NewBusiness currency={profile.currency || "USD"} />
    </div>
  );
}
