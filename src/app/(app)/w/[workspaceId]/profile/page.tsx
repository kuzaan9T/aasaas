import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { WorkspaceForm } from "@/components/workspace-form";
import { loadWorkspace } from "@/lib/load-workspace";
import { toInput } from "@/lib/workspaces";
import { DeleteWorkspace } from "./delete-workspace";

export const metadata: Metadata = { title: "Business profile" };

export default async function ProfilePage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  return (
    <div className="max-w-2xl">
      <PageTitle title="Business profile">The information the team uses to prepare your plan and advice.</PageTitle>
      <WorkspaceForm workspaceId={workspace.id} initial={toInput(workspace)} />
      <section className="mt-12 border-t pt-8">
        <h2 className="mb-3 text-lg font-semibold">Delete this business</h2>
        <DeleteWorkspace id={workspace.id} name={workspace.name} />
      </section>
    </div>
  );
}
