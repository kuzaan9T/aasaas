import type { Types } from "mongoose";
import type { AgentId } from "@/agents/agents";
import { countMessage, countRunStart } from "@/lib/budget";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { applyConfirmedCosts } from "@/lib/finance";
import { personalInput } from "@/lib/founder";
import type { InformationInput, InformationKind } from "@/lib/information-schema";
import { parseMoney } from "@/lib/money";
import { checkFinances } from "@/lib/notifications";
import { DocumentModel } from "@/models/document";
import { FinanceModel, toFinanceInputs } from "@/models/finance";
import { KnowledgeModel } from "@/models/knowledge";
import { ReportModel } from "@/models/report";
import { type RunKind, OPEN_STATUSES, RunModel } from "@/models/run";
import type { WorkspaceDoc } from "@/models/workspace";
import { createRun } from "./engine";

/** The order of the planning steps. Operations, finances and marketing need the same input, so they run together. */
const PLAN_STEPS = [
  { key: "intake" },
  { key: "answers", dependsOn: ["intake"], waitForFounder: true },
  { key: "report:market_researcher", dependsOn: ["answers"] },
  { key: "report:business_analyst", dependsOn: ["report:market_researcher"] },
  { key: "report:operations_planner", dependsOn: ["report:business_analyst"] },
  { key: "report:financial_analyst", dependsOn: ["report:business_analyst"] },
  { key: "report:marketing_strategist", dependsOn: ["report:business_analyst"] },
  {
    key: "report:critic",
    dependsOn: ["report:operations_planner", "report:financial_analyst", "report:marketing_strategist"],
  },
  { key: "report:project_manager", dependsOn: ["report:critic"] },
];

/** Which reports new information can change. Only these agents work again. */
const AFFECTED: Record<InformationKind, AgentId[]> = {
  quotation: ["operations_planner", "financial_analyst"],
  expense: ["financial_analyst"],
  feedback: ["business_analyst", "marketing_strategist"],
  competitor: ["market_researcher", "business_analyst", "marketing_strategist"],
  change: ["business_analyst", "operations_planner", "financial_analyst", "marketing_strategist"],
};

function requireAi() {
  const env = getEnv();
  if (!env.OPENAI_API_KEY || !env.TAVILY_API_KEY) {
    throw new AppError(503, "The AI service is currently unavailable. Please try again later.");
  }
}

/** Refuses early when a job cannot start, before it counts against the user's daily limit. */
async function prepare(workspace: WorkspaceDoc, userId: string, kind: RunKind) {
  requireAi();
  if (await RunModel.exists({ workspaceId: workspace._id, kind, status: { $in: OPEN_STATUSES } })) {
    throw new AppError(409, "This type of work is already in progress. Complete or cancel it before starting again.");
  }
  await countRunStart(userId);
}

export async function startPlan(workspace: WorkspaceDoc, userId: string) {
  await prepare(workspace, userId, "plan");
  return createRun(workspace._id, "plan", PLAN_STEPS, { input: await personalInput(userId, workspace._id), needsApproval: true });
}

export async function startBoardroom(
  workspace: WorkspaceDoc,
  userId: string,
  input: { question: string; research?: boolean; note?: string; advisers?: AgentId[] },
) {
  await prepare(workspace, userId, "boardroom");
  // The Project Manager chooses the advisers, then the "chair" step adds the rounds.
  return createRun(workspace._id, "boardroom", [{ key: "chair" }], { input: { ...input, ...(await personalInput(userId, workspace._id)) }, needsApproval: true });
}

export async function startDocumentReading(workspace: WorkspaceDoc, userId: string, documentId: string) {
  await prepare(workspace, userId, "document");
  return createRun(workspace._id, "document", [{ key: "extract" }], { input: { documentId } });
}

/** Checks that a question can be answered now, before it is saved. */
export async function prepareReply(workspace: WorkspaceDoc, userId: string) {
  requireAi();
  if (await RunModel.exists({ workspaceId: workspace._id, kind: "conversation", status: { $in: OPEN_STATUSES } })) {
    throw new AppError(409, "An agent is still answering your last question. Please wait for that answer first.");
  }
  await countMessage(userId);
}

/** One question to one agent. It uses the same queue, limits and records as every other job. */
export async function startReply(workspace: WorkspaceDoc, userId: string, conversationId: Types.ObjectId, agent: AgentId) {
  const input = { conversationId: String(conversationId), ...(await personalInput(userId, workspace._id, conversationId)) };
  return createRun(workspace._id, "conversation", [{ key: `reply:${agent}` }], { input });
}

/**
 * Saves information the founder confirmed and starts an update of the plan. The
 * new figures are only a proposal until the founder approves the update.
 * Returns null when there is no approved plan to update yet.
 */
export async function addInformation(workspace: WorkspaceDoc, userId: string, info: InformationInput) {
  const workspaceId = workspace._id;
  const approved = await ReportModel.distinct("agent", { workspaceId, status: "approved" });
  const affected = new Set<AgentId>([...AFFECTED[info.kind], ...(info.costs.length > 0 ? ["financial_analyst" as const] : [])]);
  const agents = [...affected].filter((id) => approved.includes(id));
  if (agents.length > 0) await prepare(workspace, userId, "update");

  const document = info.documentId
    ? await DocumentModel.findOneAndUpdate(
        { _id: info.documentId, workspaceId, confirmedAt: null },
        { $set: { confirmedAt: new Date() } },
      )
    : null;
  if (info.documentId && !document) throw new AppError(409, "This document has already been used or deleted.");

  const costs = info.costs.map(({ label, type, amount }) => ({
    label,
    type,
    amountCents: parseMoney(amount) ?? 0,
    basis: "actual" as const,
    sourceRefs: [],
  }));
  const { kind, title, details } = info;
  const knowledge = await KnowledgeModel.create({ workspaceId, kind, title, details, costs, documentId: document?._id });

  const saved = await FinanceModel.findOne({ workspaceId });
  const finance = saved && applyConfirmedCosts(toFinanceInputs(saved), costs);
  if (agents.length === 0) {
    // No plan to review yet, so the founder's own figures take the confirmed amounts at once.
    if (saved && finance) await saved.set({ costs: finance.costs }).save();
    await checkFinances(workspace);
    return null;
  }
  const updates = agents.map((id) => `report:${id}`);
  return createRun(
    workspaceId,
    "update",
    [...updates.map((key) => ({ key })), { key: "report:project_manager", dependsOn: updates }],
    { input: { knowledgeId: knowledge.id, agents, finance, ...(await personalInput(userId, workspace._id)) }, needsApproval: true },
  );
}
