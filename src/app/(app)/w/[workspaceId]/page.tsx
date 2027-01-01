import type { Metadata } from "next";
import Link from "next/link";
import { AskBox } from "@/components/ask-box";
import { AutoRefresh } from "@/components/auto-refresh";
import { Icon } from "@/components/icon";
import { PageTitle } from "@/components/page-title";
import { Button } from "@/components/ui/button";
import { nextStep, priorities, suggestQuestions } from "@/lib/dashboard";
import { calculateFinance } from "@/lib/finance";
import { greeting } from "@/lib/format-date";
import { getFounder } from "@/lib/founder";
import { loadWorkspace } from "@/lib/load-workspace";
import { formatMoney } from "@/lib/money";
import { dayIn, runPath } from "@/lib/notifications";
import { requireUserPage } from "@/lib/session";
import { listTasks } from "@/lib/tasks";
import { getTeam, teamNames } from "@/lib/team";
import { ConversationModel } from "@/models/conversation";
import { DecisionModel } from "@/models/decision";
import { FinanceModel, toFinanceInputs } from "@/models/finance";
import { ReportModel } from "@/models/report";
import { RiskModel } from "@/models/risk";
import { type RunKind, type RunStatus, RunModel, WORK_KINDS } from "@/models/run";
import { Priorities } from "./priorities";

export const metadata: Metadata = { title: "Overview" };

/** The first page of a business: one next action, the AI team, at most three tasks and three figures. */
export default async function OverviewPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const user = await requireUserPage();
  const filter = { workspaceId: workspace._id };
  const base = `/w/${workspace.id}`;
  const [runs, planned, savedFinance, tasks, highRisks, { profile, preferences }, team, last, postponed] = await Promise.all([
    RunModel.find({ ...filter, kind: { $in: WORK_KINDS } }).sort({ createdAt: -1 }).limit(20),
    ReportModel.exists({ ...filter, agent: "project_manager", status: "approved" }),
    FinanceModel.findOne(filter),
    listTasks(workspace._id),
    RiskModel.countDocuments({ ...filter, status: "open", severity: "high" }),
    getFounder(user.id),
    getTeam(user.id),
    ConversationModel.findOne({ ...filter, topic: null }).sort({ updatedAt: -1 }).select("title").lean(),
    DecisionModel.findOne({ ...filter, choice: "deferred" }).sort({ updatedAt: -1 }).select("runId").lean(),
  ]);
  const find = (status: RunStatus, ...kinds: RunKind[]) => runs.find((run) => run.status === status && kinds.includes(run.kind));
  const debate = find("awaiting_approval", "boardroom");
  const working = runs.find((run) => run.status === "queued" || run.status === "running");
  const finance = savedFinance && calculateFinance(toFinanceInputs(savedFinance));
  const monthly = finance?.scenarios.base.profitCents ?? null;
  const open = tasks.filter((task) => task.status !== "completed").length;
  const first = priorities(tasks);
  const step = nextStep({
    base,
    failed: runs[0]?.status === "failed" ? runPath(runs[0]) : undefined,
    planReady: Boolean(find("awaiting_approval", "plan", "update")),
    decision: debate ? runPath(debate) : postponed ? `${base}/boardroom/${postponed.runId}` : undefined,
    documentReady: Boolean(find("awaiting_approval", "document")),
    questions: Boolean(find("awaiting_information", "plan")),
    working: working && runPath(working),
    planned: Boolean(planned),
    hasOpenTasks: first.length > 0,
  });
  // Optional, and only before the first plan: both make the advice fit better.
  const before = planned ? [] : [
    ...(workspace.city && workspace.budgetCents != null && workspace.targetCustomers ? [] : [[`${base}/profile`, "Complete your business profile", "Add your city, budget and customers"]]),
    ...(preferences.experience || preferences.skills.length || preferences.resources.length || preferences.goals.length ? [] : [["/welcome", "Tell your AI team about yourself", "Your experience, time and resources"]]),
  ];

  return (
    <div className="space-y-10">
      {working && <AutoRefresh />}
      <div className="-mb-2">
        <PageTitle
          title={`${greeting(new Date(), profile.timeZone)}, ${user.name.trim().split(/\s+/)[0]}`}
          action={step.href && !workspace.archivedAt && <Button asChild size="lg" className="w-full sm:w-auto"><Link href={step.href}>{step.go}<Icon name="right" className="size-5" /></Link></Button>}
        >
          {step.text}
        </PageTitle>
      </div>

      <section>
        <h2 className="mb-3 text-xl font-bold tracking-tight">Ask your AI team</h2>
        <AskBox workspaceId={workspace.id} names={teamNames(team)} suggestions={suggestQuestions({ planned: Boolean(planned), monthlyProfitCents: monthly, openTasks: open, highRisks })} last={last && { id: String(last._id), title: last.title }} />
      </section>

      {first.length > 0 && (
        <section>
          <div className="mb-1 flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold tracking-tight">Today’s priorities</h2>
            <Link href={`${base}/tasks`} className="flex min-h-11 items-center gap-2 text-[0.9375rem] text-muted-foreground hover:text-foreground">View tasks<Icon name="next" className="size-4" /></Link>
          </div>
          <Priorities workspaceId={workspace.id} tasks={first.slice(0, 6)} today={dayIn(profile.timeZone || "UTC", new Date())} />
        </section>
      )}

      {before.length > 0 && (
        <section>
          <h2 className="mb-1 text-xl font-bold tracking-tight">Better advice, if you have a minute</h2>
          <ul className="divide-y border-b">
            {before.map(([href, title, text]) => (
              <li key={title}>
                <Link href={href ?? base} className="flex items-center gap-4 py-3.5 hover:text-primary">
                  <span className="min-w-0"><span className="block font-medium">{title}</span><span className="block text-sm text-muted-foreground">{text}</span></span>
                  <Icon name="next" className="ml-auto size-4 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {finance && monthly !== null && (
        <section>
          <h2 className="mb-3 text-xl font-bold tracking-tight">Business snapshot</h2>
          <dl className="grid grid-cols-3 divide-x rounded-lg bg-muted py-4">
            <Figure href={`${base}/finances`} name={monthly < 0 ? "Est. monthly loss" : "Est. monthly profit"} value={formatMoney(Math.abs(monthly), workspace.currency)} bad={monthly < 0} />
            <Figure href={`${base}/finances`} name="Break-even" value={finance.breakEvenUnits === null ? "Not reached" : `${finance.breakEvenUnits} sales`} bad={finance.breakEvenUnits === null} />
            <Figure name="Open tasks" value={String(open)} />
          </dl>
          <p className="mt-2 text-sm text-muted-foreground">Estimates for one month, from the figures under Finances.</p>
        </section>
      )}
    </div>
  );
}

function Figure({ href, name, value, bad }: { href?: string; name: string; value: string; bad?: boolean }) {
  return (
    <div className={`relative min-w-0 px-3 py-1 sm:px-8 ${href ? "hover:text-primary" : ""}`}>
      <dt className="text-sm text-muted-foreground">{name}</dt>
      <dd className={`mt-0.5 text-lg leading-tight font-bold tracking-tight break-words sm:text-2xl ${bad ? "text-destructive" : ""}`}>{href ? <Link href={href} className="after:absolute after:inset-0">{value}</Link> : value}</dd>
    </div>
  );
}
