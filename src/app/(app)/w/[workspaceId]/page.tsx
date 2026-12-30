import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";
import { calculateFinance } from "@/lib/finance";
import { loadWorkspace } from "@/lib/load-workspace";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/source-links";
import { STAGES } from "@/lib/workspace-schema";
import { recentActions } from "@/lib/workspaces";
import { FinanceModel, toFinanceInputs } from "@/models/finance";
import { ReportModel } from "@/models/report";
import { RiskModel } from "@/models/risk";
import { OPEN_STATUSES, RUN_KINDS, RUN_STATUSES, RunModel } from "@/models/run";
import { TaskModel } from "@/models/task";

const link = "font-medium text-primary underline";

export default async function OverviewPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const filter = { workspaceId: workspace._id };
  const base = `/w/${workspace.id}`;
  const [actions, runs, summary, savedFinance, tasks, risks] = await Promise.all([
    recentActions(workspace._id),
    RunModel.find({ ...filter, status: { $in: [...OPEN_STATUSES, "failed"] } }).sort({ createdAt: -1 }).limit(20),
    ReportModel.findOne({ ...filter, agent: "project_manager", status: "approved" }),
    FinanceModel.findOne(filter),
    TaskModel.find(filter).sort({ _id: 1 }),
    RiskModel.find({ ...filter, status: "open", severity: "high" }).limit(3),
  ]);
  const open = runs.filter((r) => r.status !== "failed");
  const finance = savedFinance && calculateFinance(toFinanceInputs(savedFinance));
  const done = new Set(tasks.filter((t) => t.status === "completed").map((t) => t.id as string));
  // Only tasks that can start now: everything they wait for is completed.
  const next = tasks.filter((t) => t.status !== "completed" && t.dependsOn.every((id) => done.has(String(id)))).slice(0, 5);
  const money = (cents: number) => formatMoney(cents, workspace.currency);
  const pathOf = (run: (typeof runs)[number]) =>
    run.kind === "boardroom" ? `${base}/boardroom/${run.id}` : run.kind === "document" ? `${base}/updates` : `${base}/plan`;

  const facts: [string, string][] = [
    ["Stage", STAGES[workspace.stage]],
    ["Location", [workspace.city, workspace.country].filter(Boolean).join(", ")],
    ["Money available", workspace.budgetCents == null ? "" : money(workspace.budgetCents)],
    ["Industry", workspace.industry],
    ["Customers", workspace.targetCustomers],
    ["Goals", workspace.goals],
    ["Limits", workspace.constraints],
  ];
  const missing = facts.filter(([, value]) => !value).map(([label]) => label.toLowerCase());

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_18rem]">
      {open.some((r) => r.status === "queued" || r.status === "running") && <AutoRefresh />}
      <div className="min-w-0 space-y-10">
        {open.length > 0 && (
          <section className="rounded-md border-2 border-primary bg-card p-5">
            <h2 className="text-lg font-semibold">Happening now</h2>
            <ul className="mt-2 space-y-2">
              {open.map((run) => (
                <li key={run.id} className="break-words">
                  <Link href={pathOf(run)} className={link}>{run.input.question ?? RUN_KINDS[run.kind]}</Link>
                  <span className="text-muted-foreground"> {RUN_STATUSES[run.status].toLowerCase()}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {summary ? (
          <section>
            <h2 className="text-lg font-semibold">Your plan</h2>
            <p className="mt-2 leading-relaxed break-words">{summary.content.summary}</p>
            <Link href={`${base}/plan`} className={`mt-2 inline-block ${link}`}>Read all reports</Link>
          </section>
        ) : (
          open.length === 0 && (
            <section className="rounded-md border bg-card p-5">
              <h2 className="text-lg font-semibold">You have no plan yet</h2>
              <p className="mt-1">Seven specialists can research your market, work out the costs and challenge each other.</p>
              <Link href={`${base}/plan`} className={`mt-3 inline-block ${link}`}>Plan this business</Link>
            </section>
          )
        )}
        {finance && (
          <section>
            <h2 className="text-lg font-semibold">Money</h2>
            <p className="mt-2">
              {finance.breakEvenUnits === null
                ? "At the current price each sale earns nothing, so the business never breaks even."
                : `You break even at ${finance.breakEvenUnits} sales a month. With ${finance.scenarios.base.units} sales, the expected monthly result is ${money(finance.scenarios.base.profitCents)}.`}
            </p>
            <Link href={`${base}/finances`} className={`mt-2 inline-block ${link}`}>Open finances</Link>
          </section>
        )}
        {next.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold">What to do next</h2>
            <ul className="mt-2 divide-y border-y">
              {next.map((task) => (
                <li key={task.id} className="py-2 break-words">
                  {task.title}
                  <span className="block text-sm text-muted-foreground">{[task.milestone, task.dueDate && `due ${task.dueDate}`].filter(Boolean).join(", ")}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-muted-foreground">
              {done.size} of {tasks.length} tasks completed. <Link href={`${base}/tasks`} className={link}>Open tasks</Link>
            </p>
          </section>
        )}
        {risks.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold">Biggest risks</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">{risks.map((r) => <li key={r.id} className="break-words">{r.title}</li>)}</ul>
            <Link href={`${base}/risks`} className={`mt-2 inline-block ${link}`}>Open risks</Link>
          </section>
        )}
        <section>
          <h2 className="text-lg font-semibold">The idea</h2>
          <p className="mt-2 leading-relaxed break-words whitespace-pre-line">{workspace.idea}</p>
          <dl className="mt-6 divide-y border-y">
            {facts
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="break-words whitespace-pre-line">{value}</dd>
                </div>
              ))}
          </dl>
          {missing.length > 0 && (
            <p className="mt-4 text-sm text-muted-foreground">
              Not filled in yet: {missing.join(", ")}.{" "}
              <Link href={`${base}/profile`} className="text-primary underline">Complete the profile</Link>
            </p>
          )}
        </section>
      </div>
      <section>
        <h2 className="text-lg font-semibold">Recent changes</h2>
        <ul className="mt-2 space-y-3 text-sm">
          {actions.map((entry) => (
            <li key={entry.id} className="break-words">
              {entry.action}
              <span className="block text-muted-foreground">{formatDate(entry.createdAt)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
