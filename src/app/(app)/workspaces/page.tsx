import type { Metadata } from "next";
import Link from "next/link";
import { ContinueIdea } from "@/components/saved-idea";
import { Button } from "@/components/ui/button";
import { requireUserPage } from "@/lib/session";
import { STAGES } from "@/lib/workspace-schema";
import { listWorkspaces } from "@/lib/workspaces";
import { OPEN_STATUSES, RUN_KINDS, RUN_STATUSES, RunModel, WORK_KINDS } from "@/models/run";
import { TaskModel } from "@/models/task";

export const metadata: Metadata = { title: "Your businesses" };

export default async function WorkspacesPage() {
  const user = await requireUserPage();
  const workspaces = await listWorkspaces(user.id);
  const mine = { workspaceId: { $in: workspaces.map((w) => w._id) } };
  const [runs, tasks] = await Promise.all([
    RunModel.find({ ...mine, kind: { $in: WORK_KINDS }, status: { $in: OPEN_STATUSES } }).select("workspaceId kind status").lean(),
    TaskModel.find(mine).select("workspaceId status").lean(),
  ]);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Your businesses</h1>
        {workspaces.length > 0 && (
          <Button asChild>
            <Link href="/workspaces/new">Add a business</Link>
          </Button>
        )}
      </div>
      <ContinueIdea />
      {workspaces.length === 0 ? (
        <div className="rounded-md border bg-card p-6">
          <p>You have not added a business yet. Start with your idea and add the details later.</p>
          <Button asChild className="mt-4">
            <Link href="/workspaces/new">Add your first business</Link>
          </Button>
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {workspaces.map((w) => {
            const own = tasks.filter((t) => t.workspaceId.equals(w._id));
            const open = runs.filter((r) => r.workspaceId.equals(w._id));
            return (
              <li key={w.id}>
                <Link href={`/w/${w.id}`} className="flex h-full flex-col rounded-lg border bg-card p-5 hover:border-primary">
                  <span className="text-lg font-semibold break-words">{w.name}</span>
                  <span className="text-sm text-muted-foreground">{[w.city, w.country, STAGES[w.stage]].filter(Boolean).join(", ")}</span>
                  <span className="mt-3 mb-4 line-clamp-3 break-words">{w.idea}</span>
                  <span className="mt-auto space-y-1 border-t pt-3 text-sm">
                    {open.map((r) => (
                      <span key={String(r._id)} className="block font-medium text-primary">{RUN_KINDS[r.kind]}: {RUN_STATUSES[r.status].toLowerCase()}</span>
                    ))}
                    <span className="block text-muted-foreground">
                      {own.length === 0 ? "No tasks yet" : `${own.filter((t) => t.status === "completed").length} of ${own.length} tasks completed`}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
