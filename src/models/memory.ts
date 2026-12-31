import mongoose, { type Model, Schema, type Types } from "mongoose";
import type { AgentId } from "@/agents/agents";
import type { MemoryScope } from "@/lib/chat-schema";

export type Memory = {
  userId: Types.ObjectId;
  scope: MemoryScope;
  /** The business it belongs to. null for something about the founder. */
  workspaceId: Types.ObjectId | null;
  /** The conversation it came from, if any. */
  conversationId: Types.ObjectId | null;
  text: string;
  /** Who wrote it down: the founder, or an agent that suggested it. */
  source: "founder" | AgentId;
  /** Agents never receive a suggestion before the founder has confirmed it. */
  status: "suggested" | "confirmed";
  createdAt: Date;
};

/** Something the AI team keeps in mind for later work. */
const memorySchema = new Schema<Memory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "user", required: true },
    scope: { type: String, enum: ["personal", "business", "conversation"], required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", default: null },
    conversationId: { type: Schema.Types.ObjectId, ref: "Conversation", default: null },
    text: { type: String, required: true },
    source: { type: String, default: "founder" },
    status: { type: String, enum: ["suggested", "confirmed"], required: true },
  },
  { timestamps: true },
);
memorySchema.index({ userId: 1, createdAt: -1 });

export const MemoryModel = (mongoose.models.Memory as Model<Memory>) ?? mongoose.model("Memory", memorySchema);
