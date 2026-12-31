import type { Types } from "mongoose";
import type { Conclusion, Proposal } from "@/agents/agents";
import { startBoardroom } from "@/engine/workflows";
import { CHOICES, DecisionModel } from "@/models/decision";
import { FinanceModel, toFinanceInputs } from "@/models/finance";
import { KnowledgeModel } from "@/models/knowledge";
import { type ReportDoc, ReportModel } from "@/models/report";
import { RiskModel } from "@/models/risk";
import { type RunDoc, RunModel } from "@/models/run";
import { StepModel } from "@/models/step";
import { TaskModel } from "@/models/task";
import type { WorkspaceDoc } from "@/models/workspace";
import { AppError } from "./errors";
import { applyConfirmedCosts } from "./finance";
import { checkFinances, notify } from "./notifications";
import { logAction } from "./workspaces";

// The only place where an agent's proposal becomes part of the business. Each
// change can be repeated safely, and the run is closed last. If something stops
// halfway, the run is still waiting and the founder can press the button again.

async function requireWaiting(run: RunDoc) {
  if (run.status !== "awaiting_approval") throw new AppError(409, "A decision has already been recorded.");
}
const close = (run: RunDoc) =>
  RunModel.updateOne({ _id: run._id, status: "awaiting_approval" }, { $set: { status: "completed", finishedAt: new Date() } });

export async function approveReports(workspace: WorkspaceDoc, run: RunDoc, userId: string) {
  await requireWaiting(run);
  const workspaceId = workspace._id;
  const reports = await ReportModel.find({ runId: run._id });
  const origin = run.kind === "update" ? "Approved plan update" : "Approved business plan";

  const finance = await approvedFinance(workspaceId, run, reports);
  if (finance) await FinanceModel.findOneAndUpdate({ workspaceId }, { $set: finance }, { upsert: true, runValidators: true });

  for (const report of reports) {
    await ReportModel.updateMany(
      { workspaceId, agent: report.agent, status: "approved", _id: { $ne: report._id } },
      { $set: { status: "superseded" } },
    );
    await ReportModel.updateOne({ _id: report._id }, { $set: { status: "approved" } });
    for (const [i, risk] of (report.content.risks ?? []).entries()) {
      const originKey = `${run.id}:${i}`;
      await RiskModel.updateOne({ originKey }, { $setOnInsert: { workspaceId, ...risk } }, { upsert: true });
    }
    await createTasks(workspaceId, run, origin, report.content.tasks ?? []);
  }
  await close(run);
  await logAction(workspaceId, userId, run.kind === "update" ? "Approved the plan update" : "Approved the business plan");
  const high = reports.flatMap((r) => r.content.risks ?? []).filter((r) => r.severity === "high");
  if (high.length > 0) {
    await notify({
      userId, workspaceId, key: `risks:${run.id}`, type: "risk", href: `/w/${workspace.id}/risks`,
      title: high.length === 1 ? "Your plan has a high risk" : `Your plan has ${high.length} high risks`, body: `${workspace.name}: ${high.map((r) => r.title).join(", ")}`,
    });
  }
  await checkFinances(workspace);
}

/** Uses the figures as they are now, so changes the founder made while waiting are kept. */
async function approvedFinance(workspaceId: Types.ObjectId, run: RunDoc, reports: ReportDoc[]) {
  const saved = await FinanceModel.findOne({ workspaceId });
  if (!saved) return reports.find((r) => r.content.finance)?.content.finance ?? null;
  if (!run.input.knowledgeId) return null;
  const information = await KnowledgeModel.findOne({ _id: run.input.knowledgeId, workspaceId }).orFail();
  return applyConfirmedCosts(toFinanceInputs(saved), information.costs);
}

export async function rejectReports(workspace: WorkspaceDoc, run: RunDoc, userId: string) {
  await requireWaiting(run);
  await ReportModel.updateMany({ runId: run._id, status: "draft" }, { $set: { status: "rejected" } });
  await close(run);
  await logAction(workspace._id, userId, run.kind === "update" ? "Rejected the plan update" : "Rejected the business plan");
}

/** Saves the founder's Boardroom decision. Returns the new session when more research was asked for. */
export async function decide(
  workspace: WorkspaceDoc,
  run: RunDoc,
  userId: string,
  { choice, note }: { choice: keyof typeof CHOICES; note: string },
) {
  await requireWaiting(run);
  const workspaceId = workspace._id;
  const step = await StepModel.findOne({ runId: run._id, key: "conclusion" }).orFail();
  const { recommendation, nextSteps } = step.output as Conclusion;
  const question = run.input.question ?? "";
  // $setOnInsert keeps the first decision if two requests arrive together.
  const decision = await DecisionModel.findOneAndUpdate(
    { runId: run._id },
    { $setOnInsert: { workspaceId, question, recommendation, choice, note } },
    { upsert: true, returnDocument: "after" },
  ).orFail();
  if (decision.choice === "approved") await createTasks(workspaceId, run, `Decision: ${question}`, nextSteps);
  await close(run);
  await logAction(workspaceId, userId, `Boardroom decision: ${CHOICES[decision.choice].toLowerCase()}`, question);
  return decision.choice === "more_research" ? startBoardroom(workspace, userId, { question, note, research: true }) : null;
}

/** Creates each proposed task once, keeping the order in which they depend on each other. */
async function createTasks(workspaceId: Types.ObjectId, run: RunDoc, origin: string, proposals: Proposal[]) {
  const ids: Types.ObjectId[] = [];
  for (const [i, { title, description, priority, milestone, dependsOn }] of proposals.entries()) {
    const task = await TaskModel.findOneAndUpdate(
      { originKey: `${run.id}:${i}` },
      {
        $setOnInsert: {
          workspaceId, origin, title, description, priority, milestone,
          dependsOn: dependsOn.flatMap((d) => ids[d] ?? []),
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    ).orFail();
    ids.push(task._id);
  }
}
