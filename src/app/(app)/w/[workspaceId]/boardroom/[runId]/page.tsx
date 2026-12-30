import type { Metadata } from "next";
import { isValidObjectId } from "mongoose";
import { notFound } from "next/navigation";
import { AGENTS, type AgentId, type Conclusion, type Critique, type Position, type Review } from "@/agents/agents";
import { Claims, TextList } from "@/components/claims";
import { RunProgress } from "@/components/run-progress";
import { loadWorkspace } from "@/lib/load-workspace";
import { formatDate, sourceLinks } from "@/lib/source-links";
import { CHOICES, DecisionModel } from "@/models/decision";
import { RunModel } from "@/models/run";
import { StepModel } from "@/models/step";
import { DecisionForm } from "./decision-form";

export const metadata: Metadata = { title: "Boardroom session" };

const STANCES = { agree: "Agrees with", partly: "Partly agrees with", disagree: "Disagrees with" };

export default async function SessionPage({ params }: { params: Promise<{ workspaceId: string; runId: string }> }) {
  const { workspaceId, runId } = await params;
  const workspace = await loadWorkspace(workspaceId);
  const run = isValidObjectId(runId)
    ? await RunModel.findOne({ _id: runId, workspaceId: workspace._id, kind: "boardroom" })
    : null;
  if (!run) notFound();

  const steps = await StepModel.find({ runId: run._id, status: "completed" }).sort({ _id: 1 }).lean();
  const named = <T,>(prefix: string) =>
    steps.filter((s) => s.key.startsWith(`${prefix}:`)).map((s) => ({ name: AGENTS[s.key.split(":")[1] as AgentId].name, ...(s.output as T) }));
  const positions = named<Position>("position");
  const reviews = named<Review>("review");
  const critique = named<Critique>("critique")[0];
  const conclusion = steps.find((s) => s.key === "conclusion")?.output as Conclusion | undefined;
  const decision = await DecisionModel.findOne({ runId: run._id });
  const sources = await sourceLinks(workspace._id);

  return (
    <div className="max-w-3xl space-y-12">
      <header>
        <p className="text-sm text-muted-foreground">Boardroom, {formatDate(run.createdAt)}</p>
        <h2 className="text-2xl font-semibold break-words">{run.input.question}</h2>
        {run.input.note && <p className="mt-2 break-words">Your note: {run.input.note}</p>}
      </header>

      {decision && (
        <section className="rounded-md border-2 border-primary bg-card p-5">
          <h3 className="text-lg font-semibold">Your decision: {CHOICES[decision.choice].toLowerCase()}</h3>
          {decision.note && <p className="mt-1 break-words">{decision.note}</p>}
        </section>
      )}
      {!["completed", "awaiting_approval"].includes(run.status) && <RunProgress run={run} />}

      {conclusion && (
        <section className="space-y-6">
          <h3 className="text-xl font-semibold">Recommendation</h3>
          <p className="text-lg font-medium">{conclusion.recommendation}</p>
          <p className="leading-relaxed">{conclusion.summary}</p>
          <TextList title="Where the advisers still disagree" items={conclusion.disagreements} />
          <TextList title="Check this before you commit" items={conclusion.evidenceNeeded} />
          <div>
            <h4 className="font-semibold">Options</h4>
            {conclusion.alternatives.map((option, i) => (
              <div key={i} className="mt-3 border-t pt-3">
                <p className="font-medium">{option.option}</p>
                <div className="mt-1 grid gap-4 sm:grid-cols-2">
                  <TextList title="For" items={option.advantages} />
                  <TextList title="Against" items={option.disadvantages} />
                </div>
              </div>
            ))}
          </div>
          <TextList title="Effect on money" items={conclusion.financialImplications} />
          <TextList title="Effect on daily work" items={conclusion.operationalImplications} />
          <TextList title="Next steps" items={conclusion.nextSteps.map((s) => `${s.title}. ${s.description}`)} />
        </section>
      )}
      {run.status === "awaiting_approval" && <DecisionForm workspaceId={workspace.id} runId={run.id} />}

      {positions.length > 0 && (
        <section>
          <h3 className="text-xl font-semibold">Round 1: first positions</h3>
          {positions.map((p) => (
            <article key={p.name} className="mt-6 space-y-3 border-t pt-4">
              <h4 className="font-semibold">{p.name}</h4>
              <p className="font-medium">{p.recommendation}</p>
              <p>{p.reasoning}</p>
              <Claims items={p.evidence} sources={sources} />
              <TextList title="Risks" items={p.risks} />
              <TextList title="Missing information" items={p.missingInformation} />
            </article>
          ))}
        </section>
      )}
      {(reviews.length > 0 || critique) && (
        <section>
          <h3 className="text-xl font-semibold">Round 2: answers and criticism</h3>
          {reviews.map((r) => (
            <article key={r.name} className="mt-6 space-y-2 border-t pt-4">
              <h4 className="font-semibold">
                {r.name}
                {r.changedMind && <span className="font-normal text-muted-foreground"> changed their mind</span>}
              </h4>
              {r.responses.map((response, i) => (
                <p key={i}>
                  <span className={response.stance === "disagree" ? "font-medium text-destructive" : "font-medium"}>
                    {STANCES[response.stance]} {response.to}:
                  </span>{" "}
                  {response.comment}
                </p>
              ))}
              <p className="font-medium">{r.finalRecommendation}</p>
            </article>
          ))}
          {critique && (
            <article className="mt-6 space-y-3 border-t pt-4">
              <h4 className="font-semibold">Critic</h4>
              <TextList title="Unsupported claims" items={critique.unsupportedClaims} />
              <TextList title="Contradictions" items={critique.contradictions} />
              <TextList title="Risks nobody addressed" items={critique.unaddressedRisks} />
              <TextList title="Missing evidence" items={critique.evidenceGaps} />
            </article>
          )}
        </section>
      )}
    </div>
  );
}
