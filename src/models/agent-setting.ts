import mongoose, { type Model, Schema, type Types } from "mongoose";
import type { AgentId } from "@/agents/agents";
import type { AgentSettingInput } from "@/lib/chat-schema";

export type AgentSetting = AgentSettingInput & { userId: Types.ObjectId; agent: AgentId };

/** How one user wants one agent to work. No record means the defaults. */
const agentSettingSchema = new Schema<AgentSetting>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "user", required: true },
    agent: { type: String, required: true },
    displayName: { type: String, default: "" },
    answerLength: { type: String, default: "" },
    instructions: { type: String, default: "" },
  },
  { timestamps: true },
);
agentSettingSchema.index({ userId: 1, agent: 1 }, { unique: true });

export const AgentSettingModel = (mongoose.models.AgentSetting as Model<AgentSetting>) ?? mongoose.model("AgentSetting", agentSettingSchema);
