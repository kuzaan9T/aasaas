import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";

export const SEVERITIES = ["high", "medium", "low"] as const;
export const RISK_STATUSES = { open: "Open", mitigated: "Dealt with", accepted: "Accepted" } as const;

const riskSchema = new Schema(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    /** Run and position in its list. Unique, so approving twice cannot add it twice. */
    originKey: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    mitigation: { type: String, required: true },
    severity: { type: String, enum: SEVERITIES, required: true },
    status: { type: String, enum: Object.keys(RISK_STATUSES) as (keyof typeof RISK_STATUSES)[], default: "open" },
  },
  { timestamps: true },
);

type Risk = InferSchemaType<typeof riskSchema>;
export const RiskModel = (mongoose.models.Risk as Model<Risk>) ?? mongoose.model("Risk", riskSchema);
