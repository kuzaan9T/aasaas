import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import archive from "@/components/archive.webp";
import { AutoRefresh } from "@/components/auto-refresh";
import { BreakEven } from "@/components/break-even";
import { CashChart } from "@/components/cash-chart";
import { Level } from "@/components/level";
import { Icon, type IconName } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { calculateFinance, cashOutlook, scenarioLines } from "@/lib/finance";
import { loadWorkspace } from "@/lib/load-workspace";
import { formatMoney } from "@/lib/money";
import { formatDate, greeting } from "@/lib/format-date";
import { getFounder } from "@/lib/founder";
import { rememberedFor } from "@/lib/memory";
import { runPath } from "@/lib/notifications";
import { requireUserPage } from "@/lib/session";
import { STAGES } from "@/lib/workspace-schema";
import { recentActions } from "@/lib/workspaces";
import { FinanceModel, toFinanceInputs } from "@/models/finance";
import { ReportModel } from "@/models/report";
import { RiskModel } from "@/models/risk";
import { OPEN_STATUSES, RUN_KINDS, RUN_STATUSES, RunModel, WORK_KINDS } from "@/models/run";
import { TaskModel } from "@/models/task";

export const metadata: Metadata = { title: "Overview" };

const link = "font-medium text-primary underline";
const card = "min-w-0 rounded-2xl border bg-card p-5";

export default async function OverviewPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const user = await requireUserPage();
  const filter = { workspaceId: workspace._id };
  const base = `/w/${workspace.id}`;
  const [actions, runs, summary, savedFinance, tasks, risks, { profile }, memories] = await Promise.all([
    recentActions(workspace._id, 6),
    RunModel.find({ ...filter, kind: { $in: WORK_KINDS }, status: { $in: [...OPEN_STATUSES, "failed"] } }).sort({ createdAt: -1 }).limit(20),
    ReportModel.findOne({ ...filter, agent: "project_manager", status: "approved" }),
    FinanceModel.findOne(filter),
    TaskModel.find(filter).sort({ _id: 1 }),
    RiskModel.find({ ...filter, status: "open", severity: "high" }).limit(3),
    getFounder(user.id),
    rememberedFor(user.id, workspace._id),
  ]);
  const open = runs.filter((r) => r.status !== "failed");
  const finance = savedFinance && calculateFinance(toFinanceInputs(savedFinance));
  const done = new Set(tasks.filter((t) => t.status === "completed").map((t) => t.id as string));
  // Only tasks that can start now: everything they wait for is completed.
  const next = tasks.filter((t) => t.status !== "completed" && t.dependsOn.every((id) => done.has(String(id)))).sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
  const money = (cents: number) => formatMoney(cents, workspace.currency);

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

  // Decisions first, then what could go wrong. Everything here links to where it can be done.
  const attention: { href: string; title: string; why: string; go: string; icon: IconName }[] = [
    ...open.map((run) => ({
      href: runPath(run),
      title: run.input.question ?? RUN_KINDS[run.kind],
      why: run.kind === "boardroom" ? `Boardroom: ${RUN_STATUSES[run.status].toLowerCase()}` : RUN_STATUSES[run.status],
      go: run.status === "awaiting_approval" ? "Review and decide" : run.status === "awaiting_information" ? "Answer the questions" : "View progress",
      icon: run.kind === "boardroom" ? ("boardroom" as const) : ("plan" as const),
    })),
    ...(finance && finance.scenarios.base.profitCents < 0
      ? [{ href: `${base}/simulator`, title: "Review your pricing", why: `At ${finance.scenarios.base.units} sales a month, the estimated loss is ${money(-finance.scenarios.base.profitCents)}.`, go: "Try another price", icon: "sliders" as const }]
      : []),
    ...risks.map((risk) => ({ href: `${base}/risks`, title: risk.title, why: `Unresolved high risk. ${risk.mitigation}`, go: "View risks", icon: "risk" as const })),
    ...(summary && budget === null ? [{ href: `${base}/profile`, title: "Add your startup budget", why: "Required to calculate your cash balance", go: "Edit profile", icon: "business" as const }] : []),
  ].slice(0, 6);
  const name = user.name.trim().split(/\s+/)[0];
  const [memory] = memories;

  return (
    <div className="space-y-6">
      {open.some((r) => r.status === "queued" || r.status === "running") && <AutoRefresh />}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl leading-tight font-semibold tracking-tight break-words sm:text-4xl">{greeting(new Date(), profile.timeZone)}, {name}</h2>
        <div className="flex gap-3">
          {finance && <Button asChild variant="outline"><Link href={`${base}/simulator`}><Icon name="play" />Simulate</Link></Button>}
          <Button asChild variant="outline" className="border-brand text-primary"><Link href={`${base}/tasks?new=1`}><Icon name="add" />New task</Link></Button>
        </div>
      </div>
      <nav aria-label="Your work" className="flex gap-6 overflow-x-auto border-b text-[0.9375rem]">
        <Link href={base} aria-current="page" className="border-b-2 border-brand pb-3 font-medium whitespace-nowrap">{attention.length} need you</Link>
        <Link href={`${base}/boardroom`} className="pb-3 whitespace-nowrap text-muted-foreground hover:text-foreground">Boardroom sessions</Link>
        <Link href={`${base}/history`} className="pb-3 whitespace-nowrap text-muted-foreground hover:text-foreground">All activity</Link>
      </nav>
      {!summary && open.length === 0 && (
        <section className="rounded-lg bg-panel p-6 text-white sm:p-8">
          <h2 className="text-3xl leading-tight font-semibold sm:text-4xl">Create your business plan</h2>
          <p className="mt-3 max-w-prose text-lg text-white/85">Seven AI specialists research your market, estimate your costs and challenge each other&apos;s work. This usually takes about two minutes.</p>
          <Button asChild variant="secondary" size="lg" className="mt-6">
            <Link href={`${base}/plan`}>Get started</Link>
          </Button>
        </section>
      )}
      <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className={`${card} order-2 md:order-1`}>
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 className="text-xl font-semibold">Your day</h2>
            {tasks.length > 0 && <p className="text-sm text-muted-foreground">{done.size} of {tasks.length} tasks completed</p>}
          </div>
          {next.length === 0 && <p className="text-sm text-muted-foreground">{tasks.length > 0 ? "All tasks that can start are completed." : "Tasks from your approved plan appear here. You can also add your own."}</p>}
          <ol>
            {next.slice(0, 3).map((task, i) => (
              <li key={task.id} className="relative border-l border-dashed border-input pb-6 pl-5 last:border-transparent last:pb-0">
                <span aria-hidden="true" className={`absolute top-1.5 -left-1.5 size-3 rounded-full ring-4 ring-card ${i === 0 ? "bg-brand" : "bg-input"}`} />
                <h3 className="font-semibold break-words">{task.title}</h3>
                <div className="mt-2 rounded-lg border p-3 text-sm">
                  {task.description && <p className="mb-2 line-clamp-3 break-words">{task.description}</p>}
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
                    <Level level={task.priority} noun="priority" />
                    {task.dueDate && <span>Due {formatDate(new Date(task.dueDate))}</span>}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <Button asChild variant="outline" className="mt-5 w-full"><Link href={`${base}/tasks`}>View tasks<Icon name="open" /></Link></Button>
        </section>

        <section className={`${card} order-1 md:order-2`}>
          <h2 className="mb-5 text-xl font-semibold">Needs your attention</h2>
          {attention.length === 0 && <p className="text-sm text-muted-foreground">Nothing is waiting for you.</p>}
          <ul className="grid gap-4 2xl:grid-cols-2">
            {attention.map(({ href, title, why, go, icon }) => (
              <li key={href + title} className="flex min-w-0 flex-col rounded-lg border p-4">
                <h3 className="flex gap-2.5 font-semibold"><Icon name={icon} className="mt-0.5 size-5" /><span className="line-clamp-3 min-w-0 break-words">{title}</span></h3>
                <div className="my-3 flex-1 rounded-md bg-muted p-3"><p className="line-clamp-4 text-sm break-words">{why}</p></div>
                <Button asChild variant="outline" className="w-full"><Link href={href}>{go}<Icon name="open" /></Link></Button>
              </li>
            ))}
          </ul>
        </section>

        <div className="order-3 grid gap-5 md:col-span-2 md:grid-cols-2 xl:col-span-1 xl:grid-cols-1">
          <section className="rounded-2xl bg-accent p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-xl font-semibold">AI memory</h2>
              <p className="text-sm">{memories.length} saved</p>
            </div>
            <Image src={archive} alt="" className="mx-auto my-3 w-40 mix-blend-multiply dark:rounded-2xl dark:mix-blend-normal" />
            <p className="line-clamp-3 text-center text-sm break-words">{memory ?? "Your AI team remembers only what you confirm."}</p>
            <Button asChild variant="outline" className="mt-4 w-full"><Link href="/account/memory">Open memory<Icon name="open" /></Link></Button>
          </section>
          <section className="rounded-2xl bg-accent p-5">
            <h2 className="text-xl font-semibold">What should I do next?</h2>
            <p className="mt-1 text-sm">Ask your Project Manager, who knows your plan, figures and tasks.</p>
            {/* Opens a conversation with the question filled in. Nothing is sent before the founder presses Send there. */}
            <form action={`${base}/conversations/new`} className="mt-4 grid gap-2">
              <input type="hidden" name="agent" value="project_manager" />
              <label htmlFor="next-question" className="text-sm font-medium">Write a question</label>
              <Input id="next-question" name="question" required maxLength={1000} />
              <Button type="submit">Open conversation</Button>
            </form>
          </section>
        </div>
      </div>
      {finance && <BreakEven finance={finance} money={money} />}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {outlook && (
          <Panel title={budget === null ? "Net cash flow in the first year" : "Cash balance in the first year"} href={`${base}/finances`} more="View finances">
            <p className="mb-4 text-sm text-muted-foreground">
              {budget === null
                ? "Revenue minus all costs, including startup costs. Add your startup budget to the business profile to see your cash balance."
                : `Your startup budget plus net cash flow. Expected balance after 12 months: ${money(budget)} ${(outlook.base.net[12] ?? 0) < 0 ? "−" : "+"} ${money(Math.abs(outlook.base.net[12] ?? 0))} = ${money(outlook.base.balance?.[12] ?? 0)}.`}
            </p>
            <CashChart label={budget === null ? "Net cash flow" : "Cash balance"} currency={workspace.currency} lines={scenarioLines(outlook)} range />
          </Panel>
        )}
        {summary && (
          <Panel title="Your plan" href={`${base}/plan`} more="View all reports">
            <p className="leading-relaxed break-words">{summary.content.summary}</p>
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
    <section className={card}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-xl font-semibold">{title}</h2>
        <Link href={href} className={`text-sm ${link}`}>{more}</Link>
      </div>
      {children}
    </section>
  );
}
