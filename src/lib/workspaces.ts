import { type Model, type Types, isValidObjectId } from "mongoose";
import { AuditLogModel } from "@/models/audit-log";
import { ConversationModel, MessageModel } from "@/models/conversation";
import { DecisionModel } from "@/models/decision";
import { DocumentModel } from "@/models/document";
import { FinanceModel } from "@/models/finance";
import { KnowledgeModel } from "@/models/knowledge";
import { MemoryModel } from "@/models/memory";
import { NotificationModel } from "@/models/notification";
import { ReportModel } from "@/models/report";
import { RiskModel } from "@/models/risk";
import { RunModel } from "@/models/run";
import { ScenarioModel } from "@/models/scenario";
import { SourceModel } from "@/models/source";
import { StepModel } from "@/models/step";
import { TaskModel } from "@/models/task";
import { CounterModel, UsageModel } from "@/models/usage";
import { type WorkspaceDoc, WorkspaceModel } from "@/models/workspace";
import { connectDb } from "./db";
import { AppError } from "./errors";
import { moneyToInput, parseMoney } from "./money";
import type { WorkspaceInput } from "./workspace-schema";

const MAX_WORKSPACES_PER_USER = 20;

/**
 * The one access check for business data. Every page and API route that touches
 * a workspace must go through it. Someone else's workspace gives the same 404
 * as a missing one, so its existence is not revealed.
 */
export async function requireWorkspace(workspaceId: string, userId: string): Promise<WorkspaceDoc> {
  await connectDb();
  const workspace = isValidObjectId(workspaceId)
    ? await WorkspaceModel.findOne({ _id: workspaceId, ownerId: userId })
    : null;
  if (!workspace) throw new AppError(404, "This business could not be found.");
  return workspace;
}

export async function listWorkspaces(userId: string) {
  await connectDb();
  return WorkspaceModel.find({ ownerId: userId }).sort({ updatedAt: -1 });
}

export async function createWorkspace(userId: string, input: WorkspaceInput) {
  await connectDb();
  if ((await WorkspaceModel.countDocuments({ ownerId: userId })) >= MAX_WORKSPACES_PER_USER) {
    throw new AppError(409, `You can have up to ${MAX_WORKSPACES_PER_USER} businesses. Delete one before adding another.`);
  }
  const workspace = await WorkspaceModel.create({ ownerId: userId, ...toRecord(input) });
  await logAction(workspace._id, userId, "Created the business");
  return workspace;
}

/** What the history calls each field of the profile. */
const PROFILE_FIELDS = {
  name: "business name", idea: "business idea", stage: "stage", industry: "industry", country: "country", city: "city", currency: "currency",
  budgetCents: "startup budget", targetCustomers: "target customers", goals: "goals", constraints: "constraints",
} as const;

export async function updateWorkspace(workspace: WorkspaceDoc, userId: string, input: WorkspaceInput) {
  workspace.set(toRecord(input));
  const changed = workspace.modifiedPaths();
  if (changed.length === 0) return workspace;
  await workspace.save();
  await logAction(workspace._id, userId, "Updated the business profile", `Changed: ${changed.map((path) => PROFILE_FIELDS[path as keyof typeof PROFILE_FIELDS] ?? path).join(", ")}`);
  return workspace;
}

/** Puts a business aside, or brings it back. Nothing is deleted. */
export async function setArchived(workspace: WorkspaceDoc, userId: string, archived: boolean) {
  if (archived && (await RunModel.exists({ workspaceId: workspace._id, status: { $in: ["queued", "running"] } }))) {
    throw new AppError(409, "Your AI team is still working on this business. Wait until it has finished, or cancel the work.");
  }
  await workspace.set({ archivedAt: archived ? new Date() : null }).save({ timestamps: false });
  await logAction(workspace._id, userId, archived ? "Archived the business" : "Restored the business");
}

/** A new business with the same profile. Plans, figures and decisions belong to the original. */
export async function duplicateWorkspace(workspace: WorkspaceDoc, userId: string) {
  return createWorkspace(userId, { ...toInput(workspace), name: `${workspace.name.slice(0, 93)} (copy)` });
}

/** Every collection that holds data of one business. */
const CONTENTS = [
  StepModel, RunModel, ReportModel, SourceModel, FinanceModel, KnowledgeModel, DocumentModel,
  DecisionModel, RiskModel, TaskModel, UsageModel, AuditLogModel, MessageModel, ConversationModel, MemoryModel, NotificationModel, ScenarioModel,
] as unknown as Model<{ workspaceId: Types.ObjectId }>[];

/** Deletes the contents first. If it stops halfway, the workspace is still listed and can be deleted again. */
export async function deleteWorkspace(workspaceId: Types.ObjectId) {
  for (const collection of CONTENTS) await collection.deleteMany({ workspaceId });
  await CounterModel.deleteOne({ _id: `sources:${workspaceId}` });
  await WorkspaceModel.deleteOne({ _id: workspaceId });
}

export async function deleteWorkspacesOwnedBy(userId: string) {
  for (const workspace of await listWorkspaces(userId)) await deleteWorkspace(workspace._id);
}

export async function logAction(workspaceId: Types.ObjectId, userId: string | null, action: string, detail = "") {
  await AuditLogModel.create({ workspaceId, userId, action, detail });
}

export async function recentActions(workspaceId: Types.ObjectId, limit = 8) {
  return AuditLogModel.find({ workspaceId }).sort({ createdAt: -1 }).limit(limit);
}

/** Database record -> form values. */
export function toInput(w: WorkspaceDoc): WorkspaceInput {
  const { name, idea, stage, industry, country, city, currency, targetCustomers, goals, constraints } = w;
  const budget = w.budgetCents == null ? "" : moneyToInput(w.budgetCents);
  return { name, idea, stage, industry, country, city, currency, budget, targetCustomers, goals, constraints };
}

function toRecord({ budget, ...rest }: WorkspaceInput) {
  return { ...rest, budgetCents: budget === "" ? null : parseMoney(budget) };
}
