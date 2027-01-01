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
  const count = (key: "tasks" | "risks") => reports.reduce((sum, r) => sum + (r.content[key]?.length ?? 0), 0);
  return `${run.kind === "update" ? "Plan update" : "Plan"} approved. ${added([count("tasks"), "task"], [count("risks"), "risk"])}`;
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
  return run.kind === "update" ? "Plan update rejected. Your current plan stays as it was." : "Plan rejected. Nothing was added to your business.";
}

/**
 * Saves the founder's Boardroom decision. Every decision starts as "deferred" and gets its
 * final choice last. So "Decide later" can always be decided afterwards, and when something
 * goes wrong halfway the founder can simply choose again.
 * Returns the new session when more research was asked for, and a message about what happened.
 */
export async function decide(
  workspace: WorkspaceDoc,
  run: RunDoc,
  userId: string,
  { choice, note }: { choice: keyof typeof CHOICES; note: string },
) {
  const workspaceId = workspace._id;
  const saved = await DecisionModel.findOne({ runId: run._id });
  const open = saved ? saved.choice === "deferred" : run.status === "awaiting_approval";
  if (!open) throw new AppError(409, "A decision has already been recorded.");

  const step = await StepModel.findOne({ runId: run._id, key: "conclusion" }).orFail();
  const { recommendation, nextSteps } = step.output as Conclusion;
  const question = run.input.question ?? "";
  await DecisionModel.updateOne(
    { runId: run._id },
    { $setOnInsert: { workspaceId, question, recommendation, choice: "deferred", note } },
    { upsert: true },
  );
  await close(run); // another debate can start while this decision waits

  if (choice === "approved") await createTasks(workspaceId, run, `Decision: ${question}`, nextSteps);
  const next = choice === "more_research" ? await startBoardroom(workspace, userId, { question, note, research: true }) : null;
  const decided = await DecisionModel.updateOne({ runId: run._id, choice: "deferred" }, { $set: { choice, note } });
  if (decided.matchedCount === 0) throw new AppError(409, "A decision has already been recorded.");

  await logAction(workspaceId, userId, choice === "deferred" ? "Postponed a Boardroom decision" : `Boardroom decision: ${CHOICES[choice].toLowerCase()}`, question);
  const message = {
    approved: `Recommendation approved. ${added([nextSteps.length, "task"])}`,
    rejected: "Recommendation rejected. Nothing was changed.",
    deferred: "Saved for later. You can decide at any time, here or from the overview.",
    more_research: "A new debate with a web search has started.",
  }[choice];
  return { next, message };
}

/** "Added: 2 tasks and 1 risk." */
function added(...items: [number, string][]) {
  const parts = items.filter(([count]) => count > 0).map(([count, noun]) => `${count} ${noun}${count === 1 ? "" : "s"}`);
  return parts.length > 0 ? `Added: ${parts.join(" and ")}.` : "No new tasks were needed.";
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
