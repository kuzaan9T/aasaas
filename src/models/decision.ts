import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";

export const CHOICES = {
  approved: "Approved",
  rejected: "Rejected",
  deferred: "Waiting for your decision",
  more_research: "More research requested",
} as const;

/** What the founder decided after a Boardroom session, with the advice they had at that moment. */
const decisionSchema = new Schema(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true },
    runId: { type: Schema.Types.ObjectId, ref: "Run", required: true, unique: true },
    question: { type: String, required: true },
    recommendation: { type: String, required: true },
    choice: { type: String, enum: Object.keys(CHOICES) as (keyof typeof CHOICES)[], required: true },
    note: { type: String, default: "" },
  },
  { timestamps: true },
);
decisionSchema.index({ workspaceId: 1, createdAt: -1 });

type Decision = InferSchemaType<typeof decisionSchema>;
export const DecisionModel =
  (mongoose.models.Decision as Model<Decision>) ?? mongoose.model("Decision", decisionSchema);
