import mongoose, { type HydratedDocument, type InferSchemaType, type Model, Schema } from "mongoose";

const STEP_STATUSES = ["queued", "running", "completed", "failed", "cancelled"] as const;

/** One unit of work. This collection is the job queue, the log and the progress display. */
const stepSchema = new Schema(
  {
    runId: { type: Schema.Types.ObjectId, ref: "Run", required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    /** Name inside the run, for example "market_researcher". */
    key: { type: String, required: true },
    status: { type: String, enum: STEP_STATUSES, default: "queued" },
    dependsOn: { type: [String], default: [] },
    /** Dependencies that have not finished yet. The step can start when this is empty. */
    waitingOn: { type: [String], default: [] },
    attempts: { type: Number, default: 0 },
    availableAt: { type: Date, default: () => new Date() },
    /** Proves which worker owns the step. A new one is written on every claim. */
    claimToken: { type: String, default: null },
    leaseUntil: { type: Date, default: null },
    output: { type: Schema.Types.Mixed, default: null },
    /** The part of an answer that is already written. Only for showing it early: it is not checked yet. */
    draft: { type: String, default: null },
    error: { type: String, default: null },
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
stepSchema.index({ runId: 1, key: 1 }, { unique: true });
stepSchema.index({ status: 1, availableAt: 1 });

type Step = InferSchemaType<typeof stepSchema>;
export type StepDoc = HydratedDocument<Step>;
export const StepModel = (mongoose.models.Step as Model<Step>) ?? mongoose.model("Step", stepSchema);
