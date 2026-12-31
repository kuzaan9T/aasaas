import type { Types } from "mongoose";
import { cancelRun } from "@/engine/engine";
import { prepareReply, startReply } from "@/engine/workflows";
import { type ConversationDoc, ConversationModel, type FinanceProposal, MessageModel } from "@/models/conversation";
import { FinanceModel } from "@/models/finance";
import { MemoryModel } from "@/models/memory";
import { RunModel } from "@/models/run";
import { SourceModel } from "@/models/source";
import { StepModel } from "@/models/step";
import type { WorkspaceDoc } from "@/models/workspace";
import type { AgentId } from "@/agents/agents";
import type { ChatView, Topic } from "./chat-schema";
import { AppError } from "./errors";
import { compareFinance } from "./finance";
import { formatMoney } from "./money";
import { checkFinances } from "./notifications";
import { getTeam, nameOf } from "./team";
import { loadTopic, topicPath } from "./topics";
import { logAction } from "./workspaces";

const MAX_SHOWN = 100;

export async function findConversation(workspaceId: Types.ObjectId, id: string) {
  const found = await ConversationModel.findOne({ _id: id, workspaceId });
  if (!found) throw new AppError(404, "This conversation could not be found.");
  return found;
}

/** The last conversation about this part of the business, so that its history is kept. */
export async function findByTopic(workspaceId: Types.ObjectId, { kind, id, part }: Topic) {
  return ConversationModel.findOne({ workspaceId, "topic.kind": kind, "topic.id": id, "topic.part": part }).sort({ updatedAt: -1 });
}

export async function startConversation(workspace: WorkspaceDoc, userId: string, input: { agent: AgentId; topic: Topic | null; text: string }) {
  const topic = input.topic && (await loadTopic(workspace._id, input.topic));
  await prepareReply(workspace, userId);
  const conversation = await ConversationModel.create({
    workspaceId: workspace._id,
    agent: topic?.agent ?? input.agent,
    title: input.text.length > 80 ? `${input.text.slice(0, 77)}…` : input.text,
    topic: input.topic && topic && { ...input.topic, label: topic.label },
  });
  try {
    await ask(workspace, userId, conversation, input.text);
  } catch (error) {
    await ConversationModel.deleteOne({ _id: conversation._id });
    throw error;
  }
  return conversation;
}

export async function continueConversation(workspace: WorkspaceDoc, userId: string, conversation: ConversationDoc, text: string) {
  await prepareReply(workspace, userId);
  await ask(workspace, userId, conversation, text);
}

/** Saves the question first, because the worker reads it from the database. */
async function ask(workspace: WorkspaceDoc, userId: string, conversation: ConversationDoc, text: string) {
  const message = await MessageModel.create({ workspaceId: workspace._id, conversationId: conversation._id, role: "founder", text });
  try {
    await startReply(workspace, userId, conversation._id, conversation.agent);
  } catch (error) {
    await MessageModel.deleteOne({ _id: message._id });
    throw error;
  }
}

const runsOf = (conversation: ConversationDoc) =>
  RunModel.findOne({ workspaceId: conversation.workspaceId, kind: "conversation", "input.conversationId": conversation.id }).sort({ createdAt: -1 });

/** Everything the browser shows of one conversation. Comparisons are calculated here, never by the agent. */
export async function viewConversation(workspace: WorkspaceDoc, userId: string, conversation: ConversationDoc): Promise<ChatView> {
  const workspaceId = workspace._id;
  const [newest, run, finance, suggestions, team] = await Promise.all([
    MessageModel.find({ workspaceId, conversationId: conversation._id }).sort({ createdAt: -1, _id: -1 }).limit(MAX_SHOWN).lean(),
    runsOf(conversation),
    FinanceModel.findOne({ workspaceId }).select("updatedAt").lean(),
    MemoryModel.find({ userId, conversationId: conversation._id, status: "suggested" }).lean(),
    getTeam(userId),
  ]);
  const messages = newest.reverse();
  const refs = messages.flatMap((m) => m.basedOn.flatMap((c) => c.sourceRefs));
  const sources = refs.length > 0 ? await SourceModel.find({ workspaceId, ref: { $in: refs } }).select("ref url title").lean() : [];
  const money = (cents: number) => formatMoney(cents, workspace.currency);
  const describe = ({ status, reason, before, after, basedOn }: FinanceProposal) => ({
    status: status === "open" && finance?.updatedAt.getTime() !== basedOn.getTime() ? ("outdated" as const) : status,
    reason,
    rows: compareFinance(before, after, money),
  });
  const { agent, title, topic } = conversation;
  const working = run?.status === "queued" || run?.status === "running";
  return {
    id: conversation.id,
    agent,
    agentName: nameOf(agent, team[agent]),
    title,
    topic: topic && { label: topic.label, href: topicPath(`/w/${workspace.id}`, topic) },
    messages: messages.map((m) => {
      const memory = suggestions.find((s) => m.memoryId?.equals(s._id));
      return {
        id: String(m._id), role: m.role, text: m.text, basedOn: m.basedOn,
        proposal: m.proposal && describe(m.proposal),
        memory: memory ? { id: String(memory._id), text: memory.text, scope: memory.scope } : null,
      };
    }),
    sources: Object.fromEntries(sources.map(({ ref, url, title }) => [ref, { url, title }])),
    run: run && (working || run.status === "failed") ? { id: run.id, working, error: working ? null : ((await errorOf(run._id)) ?? "The answer could not be completed.") } : null,
  };
}

/** What the agent has written so far, or null when nobody is writing. Small, because the browser asks for it often. */
export async function readDraft(workspaceId: Types.ObjectId, conversationId: string) {
  const run = await RunModel.findOne({ workspaceId, kind: "conversation", "input.conversationId": conversationId, status: { $in: ["queued", "running"] } }).select("_id").lean();
  if (!run) return null;
  return (await StepModel.findOne({ runId: run._id }).select("draft").lean())?.draft ?? "";
}

async function errorOf(runId: Types.ObjectId) {
  return (await StepModel.findOne({ runId, status: "failed" }).select("error").lean())?.error;
}

/** The founder approves or rejects new figures. Approval works only on the figures they were calculated from. */
export async function resolveProposal(workspace: WorkspaceDoc, userId: string, conversation: ConversationDoc, messageId: string, approve: boolean) {
  const workspaceId = workspace._id;
  const filter = { _id: messageId, conversationId: conversation._id, workspaceId, "proposal.status": "open" as const };
  const message = await MessageModel.findOne(filter).lean();
  if (!message?.proposal) throw new AppError(409, "A decision has already been recorded.");
  const { after, basedOn, reason } = message.proposal;
  if (approve) {
    const saved = await FinanceModel.findOneAndUpdate({ workspaceId, updatedAt: basedOn }, { $set: after }, { runValidators: true });
    if (!saved) throw new AppError(409, "Your figures have changed since this answer. Ask the question again to compare with the current figures.");
    await checkFinances(workspace);
    await logAction(workspaceId, userId, "Approved new financial figures from a conversation", reason);
  }
  await MessageModel.updateOne(filter, { $set: { "proposal.status": approve ? "approved" : "rejected" } });
}

/** The figures of an open proposal, to change them on the Finances page before saving. */
export async function openProposal(workspaceId: Types.ObjectId, messageId: string) {
  const message = await MessageModel.findOne({ _id: messageId, workspaceId, "proposal.status": "open" }).lean();
  return message?.proposal?.after ?? null;
}

/** Removes the messages, what only this conversation remembered and suggestions nobody confirmed. */
export async function deleteConversation(conversation: ConversationDoc) {
  const { _id: conversationId, workspaceId } = conversation;
  const run = await runsOf(conversation);
  if (run && ["queued", "running"].includes(run.status)) await cancelRun(run).catch(() => {}); // it finished a moment ago
  await ConversationModel.deleteOne({ _id: conversationId, workspaceId });
  await MessageModel.deleteMany({ conversationId, workspaceId });
  await MemoryModel.deleteMany({ conversationId, $or: [{ scope: "conversation" }, { status: "suggested" }] });
  // The jobs hold a copy of the preferences. The cost records stay, so that the limits remain correct.
  const runs = { workspaceId, kind: "conversation" as const, "input.conversationId": conversation.id };
  const ids = (await RunModel.find(runs).select("_id").lean()).map((r) => r._id);
  await StepModel.deleteMany({ runId: { $in: ids } });
  await RunModel.deleteMany(runs);
}
