import type { Types } from "mongoose";
import { AuditLogModel } from "@/models/audit-log";
import { ConversationModel } from "@/models/conversation";
import { DocumentModel } from "@/models/document";
import { RunModel } from "@/models/run";
import { StepModel } from "@/models/step";
import { CounterModel, UsageModel } from "@/models/usage";
import { MESSAGES_PER_DAY } from "./budget";
import { getEnv } from "./env";
import { listWorkspaces } from "./workspaces";

/** What this user did, counted from the saved records. The total of all users is never shown. */
export async function userUsage(userId: string) {
  const workspaces = await listWorkspaces(userId);
  const workspaceId = { $in: workspaces.map((w) => w._id as Types.ObjectId) };
  const since = (from: Date) => ({ workspaceId, createdAt: { $gte: from } });
  const count = async (from: Date) => {
    const [plans, debates, conversations, documents, assignments, cost] = await Promise.all([
      RunModel.countDocuments({ ...since(from), kind: { $in: ["plan", "update"] }, status: { $in: ["awaiting_approval", "completed"] } }),
      RunModel.countDocuments({ ...since(from), kind: "boardroom", status: { $in: ["awaiting_approval", "completed"] } }),
      ConversationModel.countDocuments(since(from)),
      DocumentModel.countDocuments(since(from)),
      StepModel.countDocuments({ ...since(from), status: "completed", key: { $ne: "answers" } }),
      UsageModel.aggregate<{ requests: number; micros: number }>([
        { $match: since(from) },
        { $group: { _id: null, requests: { $sum: 1 }, micros: { $sum: { $ifNull: ["$costMicros", "$reservedMicros"] } } } },
      ]),
    ]);
    return { plans, debates, conversations, documents, assignments, requests: cost[0]?.requests ?? 0, dollars: (cost[0]?.micros ?? 0) / 1_000_000 };
  };
  const today = new Date().toISOString().slice(0, 10);
  const { AI_RUNS_PER_USER_PER_DAY: jobs, AI_DAILY_LIMIT_USD: dollars } = getEnv();
  const value = async (id: string) => (await CounterModel.findById(id).lean())?.value ?? 0;
  const [month, all, jobsToday, questionsToday, spent, activity] = await Promise.all([
    count(new Date(Date.now() - 30 * 86_400_000)),
    count(new Date(0)),
    value(`runs:${userId}:${today}`),
    value(`messages:${userId}:${today}`),
    value(`ai-day:${today}`),
    AuditLogModel.find({ workspaceId }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);
  return {
    businesses: workspaces.length, month, all,
    today: { jobs: jobsToday, jobLimit: jobs, questions: questionsToday, questionLimit: MESSAGES_PER_DAY },
    /** Only whether it is nearly used up, because the amount says something about other users. */
    sharedLimitReached: spent > dollars * 1_000_000 * 0.95,
    activity: activity.map((a) => ({ id: String(a._id), action: a.action, detail: a.detail, date: a.createdAt, business: workspaces.find((w) => w._id.equals(a.workspaceId))?.name ?? "" })),
  };
}
