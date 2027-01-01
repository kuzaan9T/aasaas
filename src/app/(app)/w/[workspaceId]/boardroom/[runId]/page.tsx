import type { Metadata } from "next";
import { isValidObjectId } from "mongoose";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AGENTS } from "@/agents/agents";
import { ActionButton } from "@/components/action-button";
import { AskMore } from "@/components/ask-more";
import { AutoRefresh } from "@/components/auto-refresh";
import { TextList } from "@/components/claims";
import { DebateRounds, DebateStages, Recommendation } from "@/components/debate";
import { Button } from "@/components/ui/button";
import { type Debate, buildDebate } from "@/lib/debate";
import { loadWorkspace } from "@/lib/load-workspace";
import { formatDate } from "@/lib/format-date";
import { sourceLinks } from "@/lib/source-links";
import { CHOICES, DecisionModel } from "@/models/decision";
import { RUN_STATUSES, type RunDoc, RunModel } from "@/models/run";
import { StepModel } from "@/models/step";
import { DecisionForm } from "./decision-form";

export const metadata: Metadata = { title: "Boardroom session" };

export default async function SessionPage({ params }: { params: Promise<{ workspaceId: string; runId: string }> }) {
  const { workspaceId, runId } = await params;
  const workspace = await loadWorkspace(workspaceId);
  const run = isValidObjectId(runId)
    ? await RunModel.findOne({ _id: runId, workspaceId: workspace._id, kind: "boardroom" })
    : null;
  if (!run) notFound();

  const [steps, decision, sources] = await Promise.all([
    StepModel.find({ runId: run._id }).sort({ _id: 1 }).lean(),
    DecisionModel.findOne({ runId: run._id }),
    sourceLinks(workspace._id),
  ]);
  const debate = buildDebate(steps);
  const conclusion = debate.conclusion.said;
  // "Decide later" keeps the decision open, however long ago the debate was.
  const postponed = decision?.choice === "deferred" ? { date: formatDate(decision.updatedAt), note: decision.note } : undefined;
  const decided = decision && !postponed;
  const finished = ["completed", "awaiting_approval"].includes(run.status);

  return (
    <div className="space-y-12">
      <header className="max-w-3xl">
        <p className="text-muted-foreground">Boardroom, {formatDate(run.createdAt)}</p>
        <h1 className="mt-1 text-[1.6875rem] leading-tight font-bold tracking-tight break-words sm:text-[2rem]">{run.input.question}</h1>
        {run.input.note && <p className="mt-3 break-words">Your note: {run.input.note}</p>}
      </header>

      {!finished && <Activity run={run} debate={debate} />}

      {conclusion && (
        <section aria-label="Result" className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="space-y-6">
            <Recommendation conclusion={conclusion} />
            <AskMore workspaceId={workspace.id} about="this recommendation" topic={{ kind: "statement", id: run.id, part: "conclusion" }} />
            <TextList title={decided ? "Proposed next steps" : "Proposed next steps (added to your tasks if you approve)"} items={conclusion.nextSteps.map((s) => `${s.title}. ${s.description}`)} limit={4} />
          </div>
          <div className="xl:sticky xl:top-8 xl:self-start">
            {(postponed || (run.status === "awaiting_approval" && !decided)) && !workspace.archivedAt && <DecisionForm workspaceId={workspace.id} runId={run.id} postponed={postponed} />}
            {decided && (
              <section className="rounded-lg border-2 border-primary bg-card p-5">
                <h2 className="text-xl font-semibold">Your decision: {CHOICES[decision.choice].toLowerCase()}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{formatDate(decision.updatedAt)}</p>
                {decision.note && <p className="mt-3 break-words">{decision.note}</p>}
              </section>
            )}
          </div>
        </section>
      )}

      {conclusion && (
        <section>
          <h2 className="text-2xl font-semibold">Options compared</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {conclusion.alternatives.map((option, i) => (
              <article key={i} className="min-w-0 space-y-4 rounded-lg border bg-card p-5 sm:p-6">
                <h3 className="text-lg font-semibold break-words">{option.option}</h3>
                <TextList title="Advantages" items={option.advantages} limit={3} />
                <TextList title="Disadvantages" items={option.disadvantages} limit={3} />
              </article>
            ))}
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <TextList title="Financial impact" items={conclusion.financialImplications} limit={3} />
            <TextList title="Operational impact" items={conclusion.operationalImplications} limit={3} />
          </div>
        </section>
      )}

      {debate.advisers.length > 0 && (
        <section>
          <div className="mb-10 max-w-3xl">
            <h2 className="text-2xl font-semibold">The debate</h2>
            {debate.chair.said && <p className="mt-2 leading-relaxed break-words">{run.input.advisers ? "You" : "The Project Manager"} selected {list(debate.advisers.map((a) => `the ${a.name}`))}. {debate.chair.said.reason}</p>}
            {debate.searches?.said && debate.searches.said.searches.length > 0 && (
              <div className="mt-4">
                <TextList title={`The ${AGENTS.market_researcher.name} searched the web before the debate`} items={debate.searches.said.searches.map((s) => `“${s.query}”, ${s.found} ${s.found === 1 ? "result" : "results"}`)} />
              </div>
            )}
          </div>
          <DebateRounds debate={debate} sources={sources} ask={{ workspaceId: workspace.id, runId: run.id }} />
        </section>
      )}
    </div>
  );
}

/** What is happening while the agents work, or why the session stopped. */
function Activity({ run, debate }: { run: RunDoc; debate: Debate }) {
  const url = `/api/v1/workspaces/${run.workspaceId}/runs/${run.id}`;
  const working = run.status === "queued" || run.status === "running";
  const now = debate.stages.find((s) => s.status === "running");
  // The advisers show their own errors. These steps have no place of their own in the debate.
  const errors = [debate.chair, debate.searches, debate.conclusion].flatMap((t) => (t?.error ? [t.error] : []));
  return (
    <section aria-label="Progress" className="border-y py-6">
      {working && <AutoRefresh />}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p role="status" className="text-lg font-semibold">{working && now ? now.name : RUN_STATUSES[run.status]}</p>
          {working && <p className="mt-1 text-muted-foreground">You can leave this page. The work will continue.</p>}
          {run.status === "cancelled" && <p className="mt-1 text-muted-foreground">You stopped this debate. No decision is needed.</p>}
          {errors.map((error, i) => <p key={i} className="mt-1 text-destructive">{error}</p>)}
        </div>
        {working && <ActionButton url={url} body={{ action: "cancel" }} label="Cancel debate" done="The debate was cancelled." variant="outline" />}
        {run.status === "cancelled" && <Button asChild variant="outline"><Link href={`/w/${run.workspaceId}/boardroom?question=${encodeURIComponent(run.input.question ?? "")}`}>Ask this question again</Link></Button>}
        {run.status === "failed" && <ActionButton url={url} body={{ action: "retry" }} label="Try again" />}
      </div>
      <DebateStages stages={run.status === "cancelled" ? debate.stages.map((s) => (s.status === "completed" ? s : { ...s, status: "cancelled" })) : debate.stages} />
    </section>
  );
}

const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
