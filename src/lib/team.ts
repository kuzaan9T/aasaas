import { Types } from "mongoose";
import { AGENTS, AGENT_IDS, type AgentId } from "@/agents/agents";
import { AgentSettingModel } from "@/models/agent-setting";
import { StepModel } from "@/models/step";
import { type AgentSettingInput, NO_SETTING } from "./chat-schema";
import { connectDb } from "./db";
import { ANSWER_LENGTH, type FounderContext } from "./founder-schema";
import { listWorkspaces } from "./workspaces";

export async function getTeam(userId: string): Promise<Record<AgentId, AgentSettingInput>> {
  await connectDb();
  const saved = await AgentSettingModel.find({ userId }).lean();
  return Object.fromEntries(
    AGENT_IDS.map((id) => {
      const { displayName, answerLength, instructions } = saved.find((s) => s.agent === id) ?? NO_SETTING;
      return [id, { displayName, answerLength, instructions }];
    }),
  ) as Record<AgentId, AgentSettingInput>;
}

export async function saveAgent(userId: string, agent: AgentId, setting: AgentSettingInput) {
  await connectDb();
  await AgentSettingModel.updateOne({ userId, agent }, { $set: setting }, { upsert: true });
}

export async function resetAgent(userId: string, agent: AgentId) {
  await connectDb();
  await AgentSettingModel.deleteOne({ userId, agent });
}

export const nameOf = (agent: AgentId, setting: AgentSettingInput) => setting.displayName || AGENTS[agent].name;

/** All names for a list to choose from. The Project Manager comes first, because that is the usual choice. */
export const teamNames = (team: Record<AgentId, AgentSettingInput>) =>
  Object.fromEntries((["project_manager", ...AGENT_IDS.filter((id) => id !== "project_manager")] as AgentId[]).map((id) => [id, nameOf(id, team[id])])) as Record<AgentId, string>;

/** What each agent reads on top of the founder's general preferences. Only what was filled in. */
export async function teamContext(userId: string): Promise<Partial<Record<AgentId, FounderContext>> | undefined> {
  const team = await getTeam(userId);
  const filled = AGENT_IDS.flatMap((id) => {
    const { answerLength, instructions } = team[id];
    const own = { ...(answerLength && { answerLength: ANSWER_LENGTH[answerLength] }), ...(instructions && { instructionsForThisAgent: instructions }) };
    return Object.keys(own).length > 0 ? [[id, own]] : [];
  });
  return filled.length > 0 ? Object.fromEntries(filled) : undefined;
}

const WORK: Record<string, string> = {
  report: "Prepared a report", research: "Searched the web for a debate", position: "Presented a position in the Boardroom", review: "Responded in the Boardroom",
  critique: "Reviewed a Boardroom debate", conclusion: "Concluded a Boardroom debate", chair: "Selected advisers for a debate", intake: "Reviewed missing information", extract: "Read a document", reply: "Answered your question",
};

/** What each agent really finished, read from the same records that the worker saves. */
export async function teamActivity(userId: string) {
  const workspaces = await listWorkspaces(userId);
  const since = new Date(Date.now() - 30 * 86_400_000);
  const rows = await StepModel.aggregate<{ _id: string; count: number; last: Date; key: string; workspaceId: Types.ObjectId }>([
    { $match: { workspaceId: { $in: workspaces.map((w) => w._id) }, status: "completed", key: { $ne: "answers" } } },
    { $sort: { finishedAt: 1 } },
    { $group: {
      _id: { $ifNull: [{ $arrayElemAt: [{ $split: ["$key", ":"] }, 1] }, "project_manager"] },
      count: { $sum: { $cond: [{ $gte: ["$finishedAt", since] }, 1, 0] } },
      last: { $last: "$finishedAt" }, key: { $last: "$key" }, workspaceId: { $last: "$workspaceId" },
    } },
  ]);
  return Object.fromEntries(
    rows.map((row) => [row._id, {
      count: row.count,
      last: row.last,
      work: WORK[row.key.split(":")[0] ?? ""] ?? "Completed an assignment",
      business: workspaces.find((w) => w._id.equals(row.workspaceId))?.name ?? "",
    }]),
  ) as Partial<Record<AgentId, { count: number; last: Date; work: string; business: string }>>;
}
