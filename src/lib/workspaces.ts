import { isValidObjectId, type Types } from "mongoose";
import { AuditLogModel } from "@/models/audit-log";
import { RunModel } from "@/models/run";
import { StepModel } from "@/models/step";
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
  if (!workspace) throw new AppError(404, "This business was not found.");
  return workspace;
}

export async function listWorkspaces(userId: string) {
  await connectDb();
  return WorkspaceModel.find({ ownerId: userId }).sort({ updatedAt: -1 });
}

export async function createWorkspace(userId: string, input: WorkspaceInput) {
  await connectDb();
  if ((await WorkspaceModel.countDocuments({ ownerId: userId })) >= MAX_WORKSPACES_PER_USER) {
    throw new AppError(409, `You can have up to ${MAX_WORKSPACES_PER_USER} businesses. Delete one to add another.`);
  }
  const workspace = await WorkspaceModel.create({ ownerId: userId, ...toRecord(input) });
  await logAction(workspace._id, userId, "Created the business");
  return workspace;
}

export async function updateWorkspace(workspace: WorkspaceDoc, userId: string, input: WorkspaceInput) {
  workspace.set(toRecord(input));
  const changed = workspace.modifiedPaths();
  if (changed.length === 0) return workspace;
  await workspace.save();
  await logAction(workspace._id, userId, "Updated the business profile", `Changed: ${changed.join(", ")}`);
  return workspace;
}

/** Deletes the contents first. If it stops halfway, the workspace is still listed and can be deleted again. */
export async function deleteWorkspace(workspaceId: Types.ObjectId) {
  for (const collection of [StepModel, RunModel, AuditLogModel] as const) {
    await (collection as typeof StepModel).deleteMany({ workspaceId });
  }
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
