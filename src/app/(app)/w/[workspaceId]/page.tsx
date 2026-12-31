import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";
import { BreakEven } from "@/components/break-even";
import { CashChart } from "@/components/cash-chart";
import { Level } from "@/components/level";
import { PageTitle } from "@/components/page-title";
import { Button } from "@/components/ui/button";
import { SCENARIOS, type Scenario, calculateFinance, cashOutlook } from "@/lib/finance";
import { loadWorkspace } from "@/lib/load-workspace";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/format-date";
import { STAGES } from "@/lib/workspace-schema";
import { recentActions } from "@/lib/workspaces";
import { FinanceModel, toFinanceInputs } from "@/models/finance";
import { ReportModel } from "@/models/report";
import { RiskModel } from "@/models/risk";
import { OPEN_STATUSES, RUN_KINDS, RUN_STATUSES, RunModel, WORK_KINDS } from "@/models/run";
import { TaskModel } from "@/models/task";

export const metadata: Metadata = { title: "Overview" };

const link = "font-medium text-primary underline";

export default async function OverviewPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const filter = { workspaceId: workspace._id };
  const base = `/w/${workspace.id}`;
  const [actions, runs, summary, savedFinance, tasks, risks] = await Promise.all([
    recentActions(workspace._id, 6),
    RunModel.find({ ...filter, kind: { $in: WORK_KINDS }, status: { $in: [...OPEN_STATUSES, "failed"] } }).sort({ createdAt: -1 }).limit(20),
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
    ["Startup budget", workspace.budgetCents == null ? "" : money(workspace.budgetCents)],
    ["Industry", workspace.industry],
    ["Target customers", workspace.targetCustomers],
    ["Goals", workspace.goals],
    ["Constraints", workspace.constraints],
  ];
  const missing = facts.filter(([, value]) => !value).map(([label]) => label.toLowerCase());

  const budget = workspace.budgetCents ?? null;
  const outlook = finance && cashOutlook(finance, budget);
  const moneyLines = outlook && (Object.fromEntries(SCENARIOS.map((s) => [s, outlook[s].balance ?? outlook[s].net])) as Record<Scenario, number[]>);

  // Decisions first, then the work itself, then what could go wrong. Everything here links to where it can be done.
  const [task] = next;
  const [risk] = risks;
  const priorities = [
    ...open.map((run) => ({
      href: pathOf(run),
      title: run.input.question ?? RUN_KINDS[run.kind],
      why: run.kind === "boardroom" ? `Boardroom: ${RUN_STATUSES[run.status].toLowerCase()}` : RUN_STATUSES[run.status],
      go: run.status === "awaiting_approval" ? "Review and decide" : run.status === "awaiting_information" ? "Answer the questions" : "View progress",
    })),
    ...(task ? [{ href: `${base}/tasks`, title: task.title, why: ["Next task", task.dueDate && `due ${formatDate(new Date(task.dueDate))}`].filter(Boolean).join(", "), go: "View tasks" }] : []),
    ...(risk ? [{ href: `${base}/risks`, title: risk.title, why: "Unresolved high risk", go: "View risks" }] : []),
    ...(summary && budget === null ? [{ href: `${base}/profile`, title: "Add your startup budget", why: "Required to calculate your cash balance", go: "Edit profile" }] : []),
  ].slice(0, 4);
  const [first, ...others] = priorities;

  return (
    <div className="space-y-14">
      {open.some((r) => r.status === "queued" || r.status === "running") && <AutoRefresh />}
      <PageTitle title="Overview">{[STAGES[workspace.stage], workspace.city].filter(Boolean).join(", ")}</PageTitle>
      {first && (
        <section aria-label="Right now" className={`grid gap-x-12 gap-y-8 ${others.length > 0 ? "xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : ""}`}>
          <div className="border-t-8 border-brand pt-5">
            <p className="font-medium text-brand-ink">{first.why}</p>
            <p className="mt-2 text-2xl leading-snug font-semibold tracking-tight text-pretty break-words sm:text-3xl">{first.title}</p>
            <Button asChild size="lg" className="mt-5"><Link href={first.href}>{first.go}</Link></Button>
          </div>
          {others.length > 0 && (
            <div className="xl:border-t-2 xl:border-foreground/80 xl:pt-5">
              <h3 className="font-semibold">Also needs attention</h3>
              <ul className="mt-2 divide-y">
                {others.map(({ href, title, why }) => (
                  <li key={href + title}>
                    <Link href={href} className="group block py-3">
                      <span className="font-medium break-words text-primary group-hover:underline">{title}</span>
                      <span className="block text-sm text-muted-foreground">{why}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
      {!summary && open.length === 0 && (
        <section className="rounded-lg bg-primary p-6 text-primary-foreground sm:p-8">
          <h2 className="text-3xl leading-tight font-semibold sm:text-4xl">Create your business plan</h2>
          <p className="mt-3 max-w-prose text-lg text-white/85">Seven AI specialists research your market, estimate your costs and challenge each other&apos;s work. This usually takes about two minutes.</p>
          <Button asChild variant="secondary" size="lg" className="mt-6">
            <Link href={`${base}/plan`}>Get started</Link>
          </Button>
        </section>
      )}
      {finance && <BreakEven finance={finance} money={money} />}

      <div className="grid gap-x-12 gap-y-14 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {outlook && moneyLines && (
          <Panel title={budget === null ? "Net cash flow in the first year" : "Cash balance in the first year"} href={`${base}/finances`} more="View finances">
            <p className="mb-4 text-sm text-muted-foreground">
              {budget === null
                ? "Revenue minus all costs, including startup costs. Add your startup budget to the business profile to see your cash balance."
                : `Your startup budget plus net cash flow. Expected balance after 12 months: ${money(budget)} ${(outlook.base.net[12] ?? 0) < 0 ? "−" : "+"} ${money(Math.abs(outlook.base.net[12] ?? 0))} = ${money(outlook.base.balance?.[12] ?? 0)}.`}
            </p>
            <CashChart label={budget === null ? "Net cash flow" : "Cash balance"} currency={workspace.currency} lines={moneyLines} />
          </Panel>
        )}
        {tasks.length > 0 && (
          <Panel title="Next tasks" href={`${base}/tasks`} more="View tasks">
            <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-accent">
              <div style={{ width: `${(done.size / tasks.length) * 100}%` }} className="h-full bg-primary" />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{done.size} of {tasks.length} tasks completed</p>
            <ul className="mt-2 divide-y">
              {next.map((task) => (
                <li key={task.id} className="py-2.5 break-words">
                  {task.title}
                  <span className="mt-0.5 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
                    <Level level={task.priority} noun="priority" />
                    {[task.milestone, task.dueDate && `due ${formatDate(new Date(task.dueDate))}`].filter(Boolean).join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {summary && (
          <Panel title="Your plan" href={`${base}/plan`} more="View all reports">
            <p className="leading-relaxed break-words">{summary.content.summary}</p>
          </Panel>
        )}
        {risks.length > 0 && (
          <Panel title="High risks" href={`${base}/risks`} more="View risks">
            <ul className="divide-y">
              {risks.map((r) => (
                <li key={r.id} className="py-2.5 break-words first:pt-0">
                  <span className="font-medium">{r.title}</span>
                  <span className="block text-sm text-muted-foreground">{r.mitigation}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Panel title="Business idea" href={`${base}/profile`} more="Edit">
          <p className="leading-relaxed break-words whitespace-pre-line">{workspace.idea}</p>
          <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {facts
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="break-words whitespace-pre-line">{value}</dd>
                </div>
              ))}
          </dl>
          {missing.length > 0 && <p className="mt-4 text-sm text-muted-foreground">Not provided: {missing.join(", ")}.</p>}
        </Panel>
        <Panel title="Recent activity" href={`${base}/history`} more="View history">
          <ul className="space-y-2.5 text-sm">
            {actions.map((entry) => (
              <li key={entry.id} className="flex justify-between gap-4">
                <span className="min-w-0 break-words">{entry.action}</span>
                <span className="shrink-0 text-muted-foreground">{formatDate(entry.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function Panel({ title, href, more, children }: { title: string; href: string; more: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 border-t-2 border-foreground/80 pt-4">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-xl font-semibold">{title}</h2>
        <Link href={href} className={`text-sm ${link}`}>{more}</Link>
      </div>
      {children}
    </section>
  );
}
