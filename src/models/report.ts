import mongoose, { type HydratedDocument, type Model, Schema, type Types } from "mongoose";
import type { AgentId, ReportContent } from "@/agents/agents";

export type Report = {
  workspaceId: Types.ObjectId;
  runId: Types.ObjectId;
  stepId: Types.ObjectId;
  agent: AgentId;
  version: number;
  /** Agents only write drafts. The founder's approval makes one current. */
  status: "draft" | "approved" | "superseded" | "rejected";
  content: ReportContent;
  createdAt: Date;
};

const reportSchema = new Schema<Report>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true },
    runId: { type: Schema.Types.ObjectId, ref: "Run", required: true, index: true },
    // One report per step: a repeated step cannot save a second one.
    stepId: { type: Schema.Types.ObjectId, ref: "Step", required: true, unique: true },
    agent: { type: String, required: true },
    version: { type: Number, required: true },
    status: { type: String, enum: ["draft", "approved", "superseded", "rejected"], default: "draft" },
    content: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);
reportSchema.index({ workspaceId: 1, agent: 1, version: 1 }, { unique: true });

export type ReportDoc = HydratedDocument<Report>;
export const ReportModel = (mongoose.models.Report as Model<Report>) ?? mongoose.model("Report", reportSchema);
