import mongoose, { type HydratedDocument, type InferSchemaType, type Model, Schema } from "mongoose";

export const RUN_STATUSES = [
  "queued",
  "running",
  "awaiting_information",
  "awaiting_approval",
  "completed",
  "failed",
  "cancelled",
] as const;

/** One background job, made of one or more steps. */
const runSchema = new Schema(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true },
    kind: { type: String, required: true },
    status: { type: String, enum: RUN_STATUSES, default: "queued", index: true },
    finishedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
runSchema.index({ workspaceId: 1, createdAt: -1 });

type Run = InferSchemaType<typeof runSchema>;
export type RunDoc = HydratedDocument<Run>;
export const RunModel = (mongoose.models.Run as Model<Run>) ?? mongoose.model("Run", runSchema);
