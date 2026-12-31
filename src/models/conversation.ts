import mongoose, { type HydratedDocument, type Model, Schema, type Types } from "mongoose";
import type { AgentId, Claim } from "@/agents/agents";
import type { Topic } from "@/lib/chat-schema";
import type { FinanceInputs } from "@/lib/finance";

export type Conversation = {
  workspaceId: Types.ObjectId;
  agent: AgentId;
  title: string;
  /** The part of the business it started from, or null for a general conversation. */
  topic: (Topic & { label: string }) | null;
  /** What was said before the messages that the agent still receives word for word. */
  summary: string;
  updatedAt: Date;
};

const conversationSchema = new Schema<Conversation>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true },
    agent: { type: String, required: true },
    title: { type: String, required: true },
    topic: { type: Schema.Types.Mixed, default: null },
    summary: { type: String, default: "" },
  },
  { timestamps: true },
);
conversationSchema.index({ workspaceId: 1, updatedAt: -1 });

/** New figures an agent worked out for a "what if" question. Nothing changes until the founder approves. */
export type FinanceProposal = {
  reason: string;
  before: FinanceInputs;
  after: FinanceInputs;
  /** The version of the figures it was made from. With newer figures it can no longer be approved. */
  basedOn: Date;
  status: "open" | "approved" | "rejected";
};

export type Message = {
  workspaceId: Types.ObjectId;
  conversationId: Types.ObjectId;
  role: "founder" | "agent";
  text: string;
  basedOn: Claim[];
  proposal: FinanceProposal | null;
  /** The job that wrote an answer. Unique, so a repeated job cannot answer twice. */
  runId?: Types.ObjectId;
  /** What the agent suggested to remember after this answer. */
  memoryId?: Types.ObjectId;
  createdAt: Date;
};

const messageSchema = new Schema<Message>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    conversationId: { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
    role: { type: String, enum: ["founder", "agent"], required: true },
    text: { type: String, required: true },
    basedOn: { type: Schema.Types.Mixed, default: [] },
    proposal: { type: Schema.Types.Mixed, default: null },
    runId: { type: Schema.Types.ObjectId, ref: "Run" },
    memoryId: { type: Schema.Types.ObjectId, ref: "Memory" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
messageSchema.index({ conversationId: 1, createdAt: 1 });
messageSchema.index({ runId: 1 }, { unique: true, partialFilterExpression: { runId: { $type: "objectId" } } });

export type ConversationDoc = HydratedDocument<Conversation>;
export const ConversationModel = (mongoose.models.Conversation as Model<Conversation>) ?? mongoose.model("Conversation", conversationSchema);
export const MessageModel = (mongoose.models.Message as Model<Message>) ?? mongoose.model("Message", messageSchema);
