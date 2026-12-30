import type { Metadata } from "next";
import Link from "next/link";
import { RunProgress } from "@/components/run-progress";
import { loadWorkspace } from "@/lib/load-workspace";
import { formatDate } from "@/lib/source-links";
import { recentActions } from "@/lib/workspaces";
import { CHOICES, DecisionModel } from "@/models/decision";
import { RUN_KINDS, RunModel } from "@/models/run";
import { UsageModel } from "@/models/usage";

export const metadata: Metadata = { title: "History" };

export default async function HistoryPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const filter = { workspaceId: workspace._id };
  const [decisions, runs, actions, usage] = await Promise.all([
    DecisionModel.find(filter).sort({ createdAt: -1 }).limit(50),
    RunModel.find(filter).sort({ createdAt: -1 }).limit(20),
    recentActions(workspace._id, 50),
    UsageModel.aggregate<{ _id: string; requests: number; micros: number }>([
      { $match: filter },
      { $group: { _id: { $toString: "$runId" }, requests: { $sum: 1 }, micros: { $sum: { $ifNull: ["$costMicros", "$reservedMicros"] } } } },
    ]),
  ]);
  const costs = new Map(usage.map((u) => [u._id, u]));
  const total = usage.reduce((sum, u) => sum + u.micros, 0);
  const dollars = (micros: number) => `$${(micros / 1_000_000).toFixed(3)}`;
  return (
    <div className="max-w-3xl space-y-12">
      <section>
        <h2 className="text-lg font-semibold">Your decisions</h2>
        {decisions.length === 0 && <p className="mt-2 text-muted-foreground">No Boardroom decisions yet.</p>}
        <ul className="mt-3 divide-y border-y empty:hidden">
          {decisions.map((d) => (
            <li key={d.id} className="py-3">
              <Link href={`/w/${workspace.id}/boardroom/${d.runId}`} className="font-medium break-words text-primary underline">{d.question}</Link>
              <p className="text-sm text-muted-foreground">{CHOICES[d.choice]}, {formatDate(d.createdAt)}</p>
              <p className="mt-1 break-words">Advice at the time: {d.recommendation}</p>
              {d.note && <p className="mt-1 break-words">Your note: {d.note}</p>}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-lg font-semibold">What the agents did</h2>
        <p className="mt-1 text-muted-foreground">AI and search cost for this business so far: {dollars(total)}</p>
        <ul className="mt-3 space-y-3">
          {runs.map((run) => {
            const cost = costs.get(run.id);
            return (
              <li key={run.id}>
                <details>
                  <summary className="cursor-pointer">
                    <span className="font-medium">{RUN_KINDS[run.kind]}</span>{" "}
                    <span className="text-sm text-muted-foreground">
                      {formatDate(run.createdAt)}, {cost ? `${cost.requests} requests, ${dollars(cost.micros)}` : "no requests"}
                    </span>
                  </summary>
                  <div className="mt-3"><RunProgress run={run} /></div>
                </details>
              </li>
            );
          })}
        </ul>
      </section>
      <section>
        <h2 className="text-lg font-semibold">Changes</h2>
        <ul className="mt-3 divide-y border-y text-sm">
          {actions.map((entry) => (
            <li key={entry.id} className="py-2 break-words">
              {entry.action}{entry.detail && `: ${entry.detail}`} <span className="text-muted-foreground">{formatDate(entry.createdAt)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
