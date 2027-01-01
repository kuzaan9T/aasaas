import type { Metadata } from "next";
import Link from "next/link";
import { ManageBusiness } from "@/components/manage-business";
import { ContinueIdea } from "@/components/saved-idea";
import { Icon } from "@/components/icon";
import { PageTitle } from "@/components/page-title";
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
      <PageTitle title="Your businesses" action={all.length > 0 && <Button asChild className="w-full sm:w-auto"><Link href="/workspaces/new"><Icon name="add" />Add a business</Link></Button>}>
        {all.length > 0 ? "Choose one to continue." : "Start with your idea and add the details later."}
      </PageTitle>
      <ContinueIdea />
      {all.length > 5 || show || q || all.some((w) => w.archivedAt) ? (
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
        <Button asChild size="lg"><Link href="/workspaces/new">Add your first business</Link></Button>
      ) : workspaces.length === 0 ? (
        <p>{show === "archived" && !q ? "You have no archived businesses." : "No businesses match."} <Link href="/workspaces" className="text-primary underline">Show all active businesses</Link></p>
      ) : (
        <ul className="divide-y border-y">
          {workspaces.map((w) => {
            const own = tasks.filter((t) => t.workspaceId.equals(w._id));
            const later = postponed.filter((d) => d.workspaceId.equals(w._id)).length;
            // What waits for the founder first, then what is running. Without either, the progress of the tasks.
            const news = [
              ...runs.filter((r) => r.workspaceId.equals(w._id)).map((r) => `${RUN_KINDS[r.kind]}: ${RUN_STATUSES[r.status].toLowerCase()}`),
              ...(later > 0 ? [later === 1 ? "1 postponed decision" : `${later} postponed decisions`] : []),
            ];
            return (
              <li key={w.id} className="relative flex items-center gap-4 py-4 hover:bg-muted sm:px-3">
                <span aria-hidden="true" className="hidden size-11 shrink-0 place-items-center rounded-md bg-muted text-primary sm:grid"><Icon name="business" /></span>
                <div className="min-w-0 flex-1 gap-x-6 sm:flex sm:items-center">
                  <div className="min-w-0 flex-1">
                    <Link href={`/w/${w.id}`} className="text-lg leading-snug font-semibold break-words after:absolute after:inset-0">{w.name}</Link>
                    <p className="text-sm text-muted-foreground">{[w.city, STAGES[w.stage], w.archivedAt ? `Archived ${formatDate(w.archivedAt)}` : `Last activity ${formatDate(lastActivity(w))}`].filter(Boolean).join(" · ")}</p>
                  </div>
                  <p className="mt-1 text-sm sm:mt-0 sm:text-right">
                    {news.map((text) => <span key={text} className="block font-medium text-primary">{text}</span>)}
                    {news.length === 0 && <span className="text-muted-foreground">{own.length === 0 ? "No tasks yet" : `${own.filter((t) => t.status === "completed").length} of ${own.length} tasks completed`}</span>}
                  </p>
                </div>
                <div className="relative z-1"><ManageBusiness id={w.id} name={w.name} archived={Boolean(w.archivedAt)} /></div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
