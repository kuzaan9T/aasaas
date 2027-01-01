import type { Metadata } from "next";
import Link from "next/link";
import { ManageBusiness } from "@/components/manage-business";
import { ContinueIdea } from "@/components/saved-idea";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/format-date";
import { requireUserPage } from "@/lib/session";
import { STAGES } from "@/lib/workspace-schema";
import { listWorkspaces } from "@/lib/workspaces";
import { AuditLogModel } from "@/models/audit-log";
import { DecisionModel } from "@/models/decision";
import { OPEN_STATUSES, RUN_KINDS, RUN_STATUSES, RunModel, WORK_KINDS } from "@/models/run";
import { TaskModel } from "@/models/task";

export const metadata: Metadata = { title: "Your businesses" };

type Search = { q?: string; show?: string };

export default async function WorkspacesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUserPage();
  const { q = "", show = "" } = await searchParams;
  const all = await listWorkspaces(user.id);
  const mine = { workspaceId: { $in: all.map((w) => w._id) } };
  const [runs, tasks, activity, postponed] = await Promise.all([
    RunModel.find({ ...mine, kind: { $in: WORK_KINDS }, status: { $in: OPEN_STATUSES } }).select("workspaceId kind status").lean(),
    TaskModel.find(mine).select("workspaceId status").lean(),
    AuditLogModel.aggregate<{ _id: unknown; last: Date }>([{ $match: mine }, { $group: { _id: "$workspaceId", last: { $max: "$createdAt" } } }]),
    DecisionModel.find({ ...mine, choice: "deferred" }).select("workspaceId").lean(),
  ]);
  const lastActivity = (w: (typeof all)[number]) => activity.find((a) => w._id.equals(String(a._id)))?.last ?? w.updatedAt;
  const waits = (w: (typeof all)[number]) => runs.some((r) => r.workspaceId.equals(w._id) && r.status === "awaiting_approval") || postponed.some((d) => d.workspaceId.equals(w._id));
  const workspaces = all
    .filter((w) => (show === "archived" ? w.archivedAt : !w.archivedAt))
    .filter((w) => (show === "waiting" ? waits(w) : !(show in STAGES) || w.stage === show))
    .filter((w) => `${w.name} ${w.idea} ${w.city} ${w.industry}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => lastActivity(b).getTime() - lastActivity(a).getTime());
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Your businesses</h1>
        {all.length > 0 && (
          <Button asChild>
            <Link href="/workspaces/new">Add a business</Link>
          </Button>
        )}
      </div>
      <ContinueIdea />
      {all.length > 1 || show || q || all.some((w) => w.archivedAt) ? (
        <form role="search" className="mb-6 flex flex-wrap gap-3">
          <Input type="search" name="q" aria-label="Search your businesses" placeholder="Search your businesses" defaultValue={q} className="min-w-48 flex-1 sm:max-w-sm" />
          <Select name="show" aria-label="Show" defaultValue={show} className="w-auto">
            <option value="">All active</option>
            <option value="waiting">Awaiting your decision</option>
            {Object.entries(STAGES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            <option value="archived">Archived</option>
          </Select>
          <Button type="submit" variant="outline">Apply</Button>
        </form>
      ) : null}
      {all.length === 0 ? (
        <div className="rounded-md border bg-card p-6">
          <p>You have not added a business yet. Start with your idea and add the details later.</p>
          <Button asChild className="mt-4">
            <Link href="/workspaces/new">Add your first business</Link>
          </Button>
          <p className="mt-5 text-sm text-muted-foreground">You can also <Link href="/welcome" className="text-primary underline">tell the AI team about yourself</Link> first, so that its advice fits you.</p>
        </div>
      ) : workspaces.length === 0 ? (
        <p>{show === "archived" && !q ? "You have no archived businesses." : "No businesses match."} <Link href="/workspaces" className="text-primary underline">Show all active businesses</Link></p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {workspaces.map((w) => {
            const own = tasks.filter((t) => t.workspaceId.equals(w._id));
            const later = postponed.filter((d) => d.workspaceId.equals(w._id)).length;
            const open = runs.filter((r) => r.workspaceId.equals(w._id));
            return (
              <li key={w.id} className="flex flex-col rounded-lg border bg-card hover:border-primary">
                <Link href={`/w/${w.id}`} className="flex flex-1 flex-col p-5 pb-3">
                  <span className="text-lg font-semibold break-words">{w.name}</span>
                  <span className="text-sm text-muted-foreground">{[w.city, w.country, STAGES[w.stage]].filter(Boolean).join(", ")}</span>
                  <span className="mt-3 mb-4 line-clamp-3 break-words">{w.idea}</span>
                  <span className="mt-auto space-y-1 border-t pt-3 text-sm">
                    {open.map((r) => (
                      <span key={String(r._id)} className="block font-medium text-primary">{RUN_KINDS[r.kind]}: {RUN_STATUSES[r.status].toLowerCase()}</span>
                    ))}
                    {later > 0 && <span className="block font-medium text-primary">{later === 1 ? "1 postponed decision" : `${later} postponed decisions`}</span>}
                    <span className="block text-muted-foreground">
                      {own.length === 0 ? "No tasks yet" : `${own.filter((t) => t.status === "completed").length} of ${own.length} tasks completed`}
                    </span>
                  </span>
                </Link>
                <div className="flex items-center justify-between gap-3 px-5 pb-4 text-sm text-muted-foreground">
                  <span>{w.archivedAt ? `Archived ${formatDate(w.archivedAt)}` : `Last activity ${formatDate(lastActivity(w))}`}</span>
                  <ManageBusiness id={w.id} name={w.name} archived={Boolean(w.archivedAt)} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
