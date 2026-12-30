import type { Metadata } from "next";
import { WorkspaceForm } from "@/components/workspace-form";

export const metadata: Metadata = { title: "Add a business" };

export default function NewWorkspacePage() {
  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 text-2xl font-semibold">Add a business</h1>
      <WorkspaceForm />
    </div>
  );
}
