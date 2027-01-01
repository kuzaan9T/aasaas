import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AGENT_IDS, type AgentId } from "@/agents/agents";
import archive from "@/components/archive.webp";
import { Assistant } from "@/components/assistant";
import { AutoRefresh } from "@/components/auto-refresh";
import { BreakEven } from "@/components/break-even";
import { CashChart } from "@/components/cash-chart";
import { Disclosure } from "@/components/disclosure";
import { Fold } from "@/components/fold";
import { Icon, type IconName } from "@/components/icon";
import { Level } from "@/components/level";
import { Button } from "@/components/ui/button";
import { suggestQuestions } from "@/lib/dashboard";
import { calculateFinance, cashOutlook, scenarioLines } from "@/lib/finance";
import { formatDate, greeting } from "@/lib/format-date";
import { getFounder } from "@/lib/founder";
import { loadWorkspace } from "@/lib/load-workspace";
import { rememberedFor } from "@/lib/memory";
import { formatMoney } from "@/lib/money";
import { runPath } from "@/lib/notifications";
import { requireUserPage } from "@/lib/session";
import { getTeam, nameOf } from "@/lib/team";
import { STAGES } from "@/lib/workspace-schema";
import { recentActions } from "@/lib/workspaces";
import { AuditLogModel } from "@/models/audit-log";
import { ConversationModel } from "@/models/conversation";
import { DecisionModel } from "@/models/decision";
import { FinanceModel, toFinanceInputs } from "@/models/finance";
import { ReportModel } from "@/models/report";
import { RiskModel } from "@/models/risk";
import { OPEN_STATUSES, RUN_KINDS, RUN_STATUSES, RunModel, WORK_KINDS } from "@/models/run";
import { TaskModel } from "@/models/task";
import { type FirstStep, FirstSteps, MeetTheTeam } from "./first-steps";

export const metadata: Metadata = { title: "Overview" };

const link = "text-sm font-medium text-primary underline";
const card = "min-w-0 rounded-2xl border bg-card p-5";
const MAX_CARDS = 6;

export default async function OverviewPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const user = await requireUserPage();
  const filter = { workspaceId: workspace._id };
  const base = `/w/${workspace.id}`;
  const [actions, runs, summary, savedFinance, tasks, risks, { profile, preferences }, memories, team, last, met, reviewed, postponed] = await Promise.all([
    recentActions(workspace._id, 5),
    RunModel.find({ ...filter, kind: { $in: WORK_KINDS }, status: { $in: OPEN_STATUSES } }).sort({ createdAt: -1 }).limit(20),
    ReportModel.findOne({ ...filter, agent: "project_manager", status: "approved" }),
    FinanceModel.findOne(filter),
    TaskModel.find(filter).sort({ _id: 1 }),
    RiskModel.find({ ...filter, status: "open", severity: "high" }).limit(MAX_CARDS),
    getFounder(user.id),
    rememberedFor(user.id, workspace._id),
    getTeam(user.id),
    ConversationModel.findOne({ ...filter, agent: "project_manager", topic: null }).sort({ updatedAt: -1 }).select("title").lean(),
    RunModel.exists({ ...filter, kind: "boardroom" }),
    AuditLogModel.exists({ ...filter, action: /financial figures/ }),
    DecisionModel.find({ ...filter, choice: "deferred" }).sort({ updatedAt: -1 }).limit(3),
  ]);
  const finance = savedFinance && calculateFinance(toFinanceInputs(savedFinance));
  const done = new Set(tasks.filter((t) => t.status === "completed").map((t) => t.id as string));
  const left = tasks.filter((t) => t.status !== "completed").sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
  // A task can start when everything it waits for is completed.
  const ready = left.filter((t) => t.dependsOn.every((id) => done.has(String(id))));
  const later = left.filter((t) => !ready.slice(0, 3).includes(t)).slice(0, 4);
  const money = (cents: number) => formatMoney(cents, workspace.currency);
  const budget = workspace.budgetCents ?? null;
  const outlook = finance && cashOutlook(finance, budget);
  const monthly = finance?.scenarios.base.profitCents ?? null;
  const names = Object.fromEntries(AGENT_IDS.map((id) => [id, nameOf(id, team[id])])) as Record<AgentId, string>;

  const facts: [string, string][] = [
    ["Stage", STAGES[workspace.stage]],
    ["Location", [workspace.city, workspace.country].filter(Boolean).join(", ")],
    ["Startup budget", budget === null ? "" : money(budget)],
    ["Industry", workspace.industry],
    ["Target customers", workspace.targetCustomers],
    ["Goals", workspace.goals],
    ["Constraints", workspace.constraints],
  ];
  const missing = facts.filter(([, value]) => !value).map(([label]) => label.toLowerCase());

  // Every step is checked against saved records. Before the first approved plan it is the main part of the page.
  const plan = runs.find((r) => r.kind === "plan");
  const needed = missing.filter((label) => ["location", "startup budget", "target customers"].includes(label));
  const steps: FirstStep[] = [
    { title: "Complete your business profile", text: needed.length > 0 ? `Still missing: ${needed.join(", ")}.` : "Location, budget and customers are filled in.", done: needed.length === 0, href: `${base}/profile`, go: "Complete profile" },
    { title: "Introduce yourself to your AI team", text: "Your experience, time and resources make the advice fit you.", done: Boolean(preferences.experience || preferences.skills.length || preferences.resources.length || preferences.goals.length), href: "/account/preferences", go: "Tell the team" },
    {
      title: "Create your business plan",
      text: plan ? `${RUN_STATUSES[plan.status]}.` : "Your seven specialists research, calculate and question each other. This usually takes about two minutes.",
      done: Boolean(summary), href: `${base}/plan`,
      go: !plan ? "Start planning" : plan.status === "awaiting_approval" ? "Review the plan" : plan.status === "awaiting_information" ? "Answer the questions" : "View progress",
    },
    { title: "Review your financial figures", text: "Replace estimates with your own prices and costs, then save.", done: Boolean(reviewed), href: `${base}/finances`, go: "Review figures", later: summary || finance ? undefined : "Opens when your plan is approved." },
    { title: "Hold your first Boardroom meeting", text: "Ask one hard question and let the advisers debate it.", done: Boolean(met), href: `${base}/boardroom`, go: "Ask a question", later: summary ? undefined : "Most useful after your plan is approved." },
  ];
  const guide = summary && !met ? steps.find((s) => !s.done) : undefined;

  // Decisions first, then what could go wrong. Everything here links to where it can be done.
  const attention: { href: string; title: string; why: string; go: string; icon: IconName }[] = [
    ...runs.filter((run) => summary || run !== plan).map((run) => ({
      href: runPath(run),
      title: run.input.question ?? RUN_KINDS[run.kind],
      why: run.kind === "boardroom" ? `Boardroom: ${RUN_STATUSES[run.status].toLowerCase()}` : RUN_STATUSES[run.status],
      go: run.status === "awaiting_approval" ? "Review and decide" : run.status === "awaiting_information" ? "Answer questions" : "View progress",
      icon: run.kind === "boardroom" ? ("boardroom" as const) : ("plan" as const),
    })),
    ...postponed.map((decision) => ({ href: `${base}/boardroom/${decision.runId}`, title: decision.question, why: `Postponed on ${formatDate(decision.updatedAt)}. Waiting for your decision.`, go: "Review and decide", icon: "boardroom" as const })),
    ...(finance && monthly !== null && monthly < 0
      ? [{ href: `${base}/simulator`, title: "Review your pricing", why: `At ${finance.scenarios.base.units} sales a month, the estimated loss is ${money(-monthly)}.`, go: "Try another price", icon: "sliders" as const }]
      : []),
    ...risks.map((risk) => ({ href: `${base}/risks`, title: risk.title, why: `High risk. ${risk.mitigation}`, go: "View risk", icon: "risk" as const })),
    ...(summary && budget === null ? [{ href: `${base}/profile`, title: "Add your startup budget", why: "Required to calculate your cash balance.", go: "Edit profile", icon: "business" as const }] : []),
  ].slice(0, MAX_CARDS);

  const firstName = user.name.trim().split(/\s+/)[0];
  const suggestions = suggestQuestions({ planned: Boolean(summary), monthlyProfitCents: monthly, openTasks: left.length, highRisks: risks.length });
  const assistant = <Assistant workspaceId={workspace.id} agent="project_manager" agentName={names.project_manager} suggestions={suggestions} last={last && { id: String(last._id), title: last.title }} />;
  const working = runs.some((r) => r.status === "queued" || r.status === "running");

  const attentionPanel = (
    <section className={`${card} @container flex flex-col`}>
      <h2 className="mb-4 text-lg font-semibold">Needs your attention</h2>
      {attention.length === 0 && <p className="text-sm text-muted-foreground">Nothing is waiting for you.</p>}
      {/* Two columns as soon as the panel is wide enough. With an odd number, the first and most important one is wide. */}
      <ul className="grid flex-1 gap-3 @[26rem]:grid-cols-2">
        {attention.map(({ href, title, why, go, icon }, i) => (
          <li key={href + title} className={`flex min-w-0 flex-col rounded-xl border p-4 ${i === 0 && attention.length % 2 === 1 ? "@[26rem]:col-span-2" : ""}`}>
            <h3 className="flex gap-2.5 leading-snug font-semibold"><Icon name={icon} className="size-5 text-primary" /><span className="line-clamp-3 min-w-0 break-words">{title}</span></h3>
            <p className="mt-2 mb-3 line-clamp-3 flex-1 text-sm break-words text-muted-foreground">{why}</p>
            <Button asChild variant="outline" size="sm" className="self-start"><Link href={href}>{go}<Icon name="open" /></Link></Button>
          </li>
        ))}
      </ul>
    </section>
  );
  const dayPanel = (
    <section className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-lg font-semibold">Your day</h2>
        <Link href={`${base}/tasks`} className={link}>View tasks</Link>
      </div>
      {tasks.length > 0 && (
        <>
          <div aria-hidden="true" className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"><div style={{ width: `${(done.size / tasks.length) * 100}%` }} className="h-full bg-brand" /></div>
          <p className="mt-1.5 text-sm text-muted-foreground">{done.size} of {tasks.length} tasks completed</p>
        </>
      )}
      {ready.length === 0 && <p className="mt-3 text-sm text-muted-foreground">{tasks.length > 0 ? "All tasks that can start are completed." : "No tasks yet. Add one yourself, or approve a plan."}</p>}
      <ol className="mt-4">
        {ready.slice(0, 3).map((task, i) => (
          <li key={task.id} className="relative border-l border-dashed border-input pb-5 pl-5 last:border-transparent last:pb-0">
            <span aria-hidden="true" className={`absolute top-1.5 -left-1.5 size-3 rounded-full ring-4 ring-card ${i === 0 ? "bg-brand" : "bg-input"}`} />
            <h3 className="line-clamp-3 leading-snug font-semibold break-words">{task.title}</h3>
            {task.description && i === 0 && <p className="mt-1 line-clamp-2 text-sm break-words text-muted-foreground">{task.description}</p>}
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <Level level={task.priority} noun="priority" />
              {task.dueDate && <span>Due {formatDate(new Date(task.dueDate))}</span>}
            </p>
          </li>
        ))}
      </ol>
      {later.length > 0 && (
        <div className="mt-5 hidden border-t pt-4 md:block">
          <h3 className="text-sm font-semibold">Coming up</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {later.map((task) => {
              const first = tasks.find((t) => task.dependsOn.some((id) => String(id) === t.id) && !done.has(t.id));
              return (
                <li key={task.id} className="break-words">
                  <span className="line-clamp-2">{task.title}</span>
                  <span className="line-clamp-1 text-muted-foreground">{first ? `After: ${first.title}` : task.dueDate ? `Due ${formatDate(new Date(task.dueDate))}` : "Can start now"}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );

  const memoryPanel = (
    <section className="flex items-center gap-4 rounded-2xl border bg-card p-4">
      <Image src={archive} alt="" className="w-20 shrink-0 mix-blend-multiply dark:hue-rotate-180 dark:invert dark:mix-blend-screen" />
      <div className="min-w-0 text-sm">
        <h2 className="text-base font-semibold">AI memory: {memories.length} saved</h2>
        <p className="mt-0.5 line-clamp-2 break-words text-muted-foreground">{memories[0] ?? "Your AI team remembers only what you confirm."}</p>
        <Link href="/account/memory" className={`mt-1 inline-block ${link}`}>Open memory</Link>
      </div>
    </section>
  );
  const financePanels = finance && outlook && (
    <div className="@container">
      <div className="grid gap-5 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
        <BreakEven finance={finance} money={money} compact />
        <Fold title={budget === null ? "Net cash flow in the first year" : "Cash balance in the first year"} side={<Link href={`${base}/finances`} className={link}>View finances</Link>}>
          <CashChart label={budget === null ? "Net cash flow" : "Cash balance"} currency={workspace.currency} lines={scenarioLines(outlook)} range />
          <p className="mt-4 text-sm text-muted-foreground">
            {budget === null
              ? "Revenue minus all costs, including startup costs. Add your startup budget to the business profile to see your cash balance."
              : `Your startup budget plus net cash flow. Expected balance after 12 months: ${money(budget)} ${(outlook.base.net[12] ?? 0) < 0 ? "−" : "+"} ${money(Math.abs(outlook.base.net[12] ?? 0))} = ${money(outlook.base.balance?.[12] ?? 0)}.`}
          </p>
        </Fold>
      </div>
    </div>
  );
  // With little to decide there is room for the plan. Otherwise it opens at the end of the page.
  const planBeside = attention.length < 3;
  // A long first column runs beside the money. A short one would leave a hole, so the money gets the full width.
  const longDay = left.length > 2;

  return (
    <div className="space-y-5">
      {working && <AutoRefresh />}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h2 className="text-3xl leading-tight font-semibold tracking-tight break-words">{summary ? `${greeting(new Date(), profile.timeZone)}, ${firstName}` : `Welcome, ${firstName}. Let's build your business.`}</h2>
          {!summary && <p className="mt-2 line-clamp-2 max-w-2xl break-words text-muted-foreground">{workspace.idea}</p>}
        </div>
        {(summary || finance || tasks.length > 0) && (
          <div className="flex gap-3">
            {finance && <Button asChild variant="outline"><Link href={`${base}/simulator`}><Icon name="play" />Simulate</Link></Button>}
            <Button asChild variant="outline" className="border-brand text-primary"><Link href={`${base}/tasks?new=1`}><Icon name="add" />New task</Link></Button>
          </div>
        )}
      </div>

      {!summary ? (
        <>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
            <div className="grid gap-5">
              <FirstSteps steps={steps} />
              {attention.length > 0 && attentionPanel}
            </div>
            <div className="grid gap-5">
              {assistant}
              {tasks.length > 0 && dayPanel}
              {memoryPanel}
            </div>
          </div>
          {financePanels}
          <MeetTheTeam names={names} />
        </>
      ) : (
        <>
          {guide && (
            <p className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-muted px-4 py-3 text-sm">
              <span><b>First steps: {steps.filter((s) => s.done).length} of {steps.length}.</b> Next: {guide.title.toLowerCase()}.</span>
              <Link href={guide.href} className={link}>{guide.go}</Link>
            </p>
          )}
          <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)_minmax(0,1.1fr)] xl:grid-rows-[auto_1fr]">
            <div className={`order-2 grid gap-5 xl:order-1 ${longDay ? "xl:row-span-2" : ""}`}>
              {dayPanel}
              <Fold title="Recent activity" side={<Link href={`${base}/history`} className={link}>View history</Link>} className="hidden xl:block">
                <Activity actions={actions} />
              </Fold>
            </div>
            <div className={`order-1 grid gap-5 md:col-span-2 xl:order-2 xl:col-span-1 ${planBeside ? "" : "xl:self-stretch"}`}>
              {attentionPanel}
              {planBeside && (
                <Fold title="Your plan" side={<Link href={`${base}/plan`} className={link}>View all reports</Link>}>
                  <p className="line-clamp-6 leading-relaxed break-words">{summary.content.summary}</p>
                </Fold>
              )}
            </div>
            <div className="order-3 grid gap-5">
              {assistant}
              {memoryPanel}
            </div>
            {financePanels && <div className={`order-4 md:col-span-2 ${longDay ? "xl:col-start-2" : "xl:col-span-3"}`}>{financePanels}</div>}
          </div>
        </>
      )}

      {summary && (
        <div className="rounded-2xl border bg-card px-5 py-2">
          {!planBeside && (
            <Disclosure summary="Plan summary" className="border-b">
              <p className="max-w-prose pb-3 leading-relaxed break-words">{summary.content.summary}</p>
              <Link href={`${base}/plan`} className={`mb-3 inline-block ${link}`}>View all reports</Link>
            </Disclosure>
          )}
          <Disclosure summary="Business details">
            <p className="max-w-prose leading-relaxed break-words whitespace-pre-line">{workspace.idea}</p>
            <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {facts.filter(([, value]) => value).map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="break-words whitespace-pre-line">{value}</dd>
                </div>
              ))}
            </dl>
            {missing.length > 0 && <p className="mt-4 text-sm text-muted-foreground">Not provided: {missing.join(", ")}.</p>}
            <Link href={`${base}/profile`} className={`my-3 inline-block ${link}`}>Edit business profile</Link>
          </Disclosure>
          <Disclosure summary="Recent activity" className="border-t xl:hidden">
            <Activity actions={actions} />
            <Link href={`${base}/history`} className={`my-3 inline-block ${link}`}>View history</Link>
          </Disclosure>
        </div>
      )}
    </div>
  );
}

function Activity({ actions }: { actions: { id: string; action: string; createdAt: Date }[] }) {
  return (
    <ul className="space-y-2.5 text-sm">
      {actions.map((entry) => (
        <li key={entry.id} className="break-words">{entry.action}<span className="block text-muted-foreground">{formatDate(entry.createdAt)}</span></li>
      ))}
    </ul>
  );
}
