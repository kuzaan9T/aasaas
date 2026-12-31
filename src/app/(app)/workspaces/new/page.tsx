import type { Metadata } from "next";
import { NewBusiness } from "./new-business";

export const metadata: Metadata = { title: "Add a business" };

export default function NewWorkspacePage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-lg font-semibold">Add a business</h1>
      <NewBusiness />
    </div>
  );
}
