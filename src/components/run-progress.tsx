import { AGENTS, type AgentId } from "@/agents/agents";
import { RUN_STATUSES, type RunDoc } from "@/models/run";
import { StepModel } from "@/models/step";
import { ActionButton } from "./action-button";
import { AutoRefresh } from "./auto-refresh";

const NAMES: Record<string, string> = {
  intake: "Project Manager reviews missing information",
  answers: "Your answers",
  chair: "Project Manager selects the advisers",
  conclusion: "Project Manager prepares the recommendation",
  extract: "Reading the document",
};
const VERBS: Record<string, string> = { report: "prepares a report", research: "searches the web", position: "presents a position", review: "responds to the other advisers", critique: "examines every position" };
const STATES = { queued: "Queued", running: "In progress", completed: "Completed", failed: "Failed", cancelled: "Cancelled" };

function stepName(key: string) {
  const [verb = "", agent] = key.split(":");
  return agent ? `${AGENTS[agent as AgentId].name} ${VERBS[verb]}` : (NAMES[key] ?? key);
}

/** The steps of a job, read from the same records the worker uses. */
export async function RunProgress({ run }: { run: RunDoc }) {
  const steps = await StepModel.find({ runId: run._id }).sort({ _id: 1 });
  const url = `/api/v1/workspaces/${run.workspaceId}/runs/${run.id}`;
  const working = run.status === "queued" || run.status === "running";
  return (
    <section aria-label="Progress" className="rounded-md border bg-card p-4">
      {working && <AutoRefresh />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-medium" role="status">
          {RUN_STATUSES[run.status]}
        </p>
        {(working || run.status === "awaiting_information") && (
          <ActionButton url={url} body={{ action: "cancel" }} label="Cancel" variant="outline" />
        )}
        {run.status === "failed" && <ActionButton url={url} body={{ action: "retry" }} label="Try again" />}
      </div>
      <ol className="mt-3 divide-y text-sm">
        {steps.map((step) => (
          <li key={step.id} className="flex justify-between gap-4 py-2">
            <span>
              {stepName(step.key)}
              {step.error && <span className="block text-destructive">{step.error}</span>}
            </span>
            <span className={step.status === "running" ? "font-medium text-primary" : "text-muted-foreground"}>
              {STATES[step.status]}
            </span>
          </li>
        ))}
      </ol>
      {working && <p className="mt-3 text-sm text-muted-foreground">You can leave this page. The work will continue.</p>}
    </section>
  );
}
