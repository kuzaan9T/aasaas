import mongoose, { type HydratedDocument, type Model, Schema, type Types } from "mongoose";
import type { AgentId } from "@/agents/agents";
import type { FinanceInputs } from "@/lib/finance";

export const RUN_STATUSES = {
  queued: "Waiting to start",
  running: "Working",
  awaiting_information: "Waiting for your answers",
  awaiting_approval: "Waiting for your decision",
  completed: "Finished",
  failed: "Stopped by a problem",
  cancelled: "Cancelled",
} as const;
export type RunStatus = keyof typeof RUN_STATUSES;
export const OPEN_STATUSES: RunStatus[] = ["queued", "running", "awaiting_information", "awaiting_approval"];

export const RUN_KINDS = {
  plan: "Business plan",
  boardroom: "Boardroom",
  update: "Plan update",
  document: "Document reading",
} as const;
export type RunKind = keyof typeof RUN_KINDS;

/** What a run works on. Which fields are used depends on its kind. */
export type RunInput = {
  question?: string;
  /** Boardroom: search the web before the debate. */
  research?: boolean;
  /** Boardroom: what the founder added when asking for more research. */
  note?: string;
  knowledgeId?: string;
  documentId?: string;
  agents?: AgentId[];
  /** Update: the figures with the confirmed amounts filled in, used only after approval. */
  finance?: FinanceInputs | null;
};

export type Run = {
  workspaceId: Types.ObjectId;
  kind: RunKind;
  status: RunStatus;
  input: RunInput;
  /** Questions the Project Manager asks before planning starts. */
  questions: string[];
  /** When the steps are done, wait for the founder instead of finishing. */
  needsApproval: boolean;
  finishedAt: Date | null;
  createdAt: Date;
};

/** One background job, made of one or more steps. */
const runSchema = new Schema<Run>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true },
    kind: { type: String, enum: Object.keys(RUN_KINDS) as RunKind[], required: true },
    status: { type: String, enum: Object.keys(RUN_STATUSES) as RunStatus[], default: "queued", index: true },
    input: { type: Schema.Types.Mixed, default: {} },
    questions: { type: [String], default: [] },
    needsApproval: { type: Boolean, default: false },
    finishedAt: { type: Date, default: null },
  },
  { timestamps: true, minimize: false },
);
runSchema.index({ workspaceId: 1, createdAt: -1 });
// The database itself allows only one open job of each kind per business.
runSchema.index(
  { workspaceId: 1, kind: 1 },
  { unique: true, name: "one_open_run_per_kind", partialFilterExpression: { status: { $in: OPEN_STATUSES } } },
);

export type RunDoc = HydratedDocument<Run>;
export const RunModel = (mongoose.models.Run as Model<Run>) ?? mongoose.model("Run", runSchema);
