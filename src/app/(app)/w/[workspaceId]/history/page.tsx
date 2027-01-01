import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/page-title";
import { RunProgress } from "@/components/run-progress";
import { formatDate } from "@/lib/format-date";
import { loadWorkspace } from "@/lib/load-workspace";
import { recentActions } from "@/lib/workspaces";
import { CHOICES, DecisionModel } from "@/models/decision";
import { RUN_KINDS, RunModel, WORK_KINDS } from "@/models/run";
import { UsageModel } from "@/models/usage";

export const metadata: Metadata = { title: "History" };

const FILTERS = { all: "Everything", decisions: "Your decisions", ai: "AI work and costs", activity: "Activity log" } as const;
type Filter = keyof typeof FILTERS;
type Entry = { id: string; date: Date; filter: Filter; content: React.ReactNode };

// The full log repeats what the decisions and the AI work already say, so "Everything" leaves these lines out.
const REPEATED = ["Boardroom decision", "Postponed a Boardroom decision", "Opened a Boardroom session", "Asked the team for a business plan"];

type Props = { params: Promise<{ workspaceId: string }>; searchParams: Promise<{ show?: string }> };

/** One list, newest first, grouped by day. */
export default async function HistoryPage({ params, searchParams }: Props) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const { show = "all" } = await searchParams;
  const chosen = show in FILTERS ? (show as Filter) : "all";
  const filter = { workspaceId: workspace._id };
  const [decisions, runs, actions, usage] = await Promise.all([
    DecisionModel.find(filter).sort({ updatedAt: -1 }).limit(50),
    RunModel.find({ ...filter, kind: { $in: WORK_KINDS } }).sort({ createdAt: -1 }).limit(20),
    recentActions(workspace._id, 50),
    UsageModel.aggregate<{ _id: string; requests: number; micros: number; unknown: number }>([
      { $match: filter },
      { $group: { _id: { $toString: "$runId" }, requests: { $sum: 1 }, micros: { $sum: { $ifNull: ["$costMicros", "$reservedMicros"] } }, unknown: { $sum: { $cond: [{ $eq: ["$costMicros", null] }, 1, 0] } } } },
    ]),
  ]);
  const costs = new Map(usage.map((u) => [u._id, u]));
  const total = usage.reduce((sum, u) => sum + u.micros, 0);
  // When a request fails, its real cost is unknown and the highest possible cost is counted.
  const dollars = (micros: number, unknown: number) => `${unknown > 0 ? "up to " : ""}USD ${(micros / 1_000_000).toFixed(3)}`;

  const all: Entry[] = [
    ...decisions.map((d) => ({
      id: d.id as string, date: d.updatedAt, filter: "decisions" as const,
      content: (
        <>
          <Link href={`/w/${workspace.id}/boardroom/${d.runId}`} className="font-medium break-words text-primary underline">{d.question}</Link>
          <p className="text-sm text-muted-foreground">Your decision: {CHOICES[d.choice].toLowerCase()}</p>
          <p className="mt-1 break-words">Recommendation at the time: {d.recommendation}</p>
          {d.note && <p className="mt-1 break-words">Your note: {d.note}</p>}
        </>
      ),
    })),
    ...runs.map((run) => {
      const cost = costs.get(run.id);
      return {
        id: run.id as string, date: run.createdAt, filter: "ai" as const,
        content: (
          <details>
            <summary className="cursor-pointer">
              <span className="font-medium">{RUN_KINDS[run.kind]}</span>{" "}
              <span className="text-sm text-muted-foreground">{cost ? `${cost.requests} ${cost.requests === 1 ? "request" : "requests"}, ${dollars(cost.micros, cost.unknown)}` : "no requests"}</span>
            </summary>
            <div className="mt-3"><RunProgress run={run} /></div>
          </details>
        ),
      };
    }),
    ...actions.map((a) => ({
      id: a.id as string, date: a.createdAt, filter: "activity" as const, repeated: REPEATED.some((text) => a.action.startsWith(text)),
      content: <p className="break-words">{a.action}{a.detail && `: ${a.detail}`}</p>,
    })).filter((a) => chosen === "activity" || !a.repeated),
  ];
  const entries = all.filter((e) => chosen === "all" || e.filter === chosen).sort((a, b) => b.date.getTime() - a.date.getTime());
  const days = [...new Set(entries.map((e) => formatDate(e.date)))];

  return (
    <div className="max-w-3xl">
      <PageTitle title="History">What you decided and what your AI team did. Total AI and search cost for this business: {dollars(total, usage.reduce((sum, u) => sum + u.unknown, 0))}</PageTitle>
      <nav aria-label="Show history" className="flex flex-wrap gap-2">
        {Object.entries(FILTERS).map(([key, label]) => (
          <Link key={key} href={key === "all" ? `/w/${workspace.id}/history` : `?show=${key}`} scroll={false} aria-current={key === chosen ? "true" : undefined} className="chip">{label}</Link>
        ))}
      </nav>
      {entries.length === 0 && <p className="mt-8 text-muted-foreground">{chosen === "decisions" ? "No Boardroom decisions have been recorded." : "Nothing has been recorded yet."}</p>}
      {days.map((day) => (
        <section key={day} className="mt-8">
          <h2 className="text-sm font-semibold text-muted-foreground">{day}</h2>
          <ul className="mt-2 divide-y border-y">
            {entries.filter((e) => formatDate(e.date) === day).map((e) => <li key={e.id} className="py-3">{e.content}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
