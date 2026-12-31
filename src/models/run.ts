import mongoose, { type HydratedDocument, type Model, Schema, type Types } from "mongoose";
import type { AgentId } from "@/agents/agents";
import type { FinanceInputs } from "@/lib/finance";
import type { FounderContext } from "@/lib/founder-schema";

export const RUN_STATUSES = {
  queued: "Queued",
  running: "In progress",
  awaiting_information: "Awaiting your answers",
  awaiting_approval: "Awaiting your decision",
  completed: "Completed",
  failed: "Stopped due to an error",
  cancelled: "Cancelled",
} as const;
export type RunStatus = keyof typeof RUN_STATUSES;
export const OPEN_STATUSES: RunStatus[] = ["queued", "running", "awaiting_information", "awaiting_approval"];

export const RUN_KINDS = {
  plan: "Business plan",
  boardroom: "Boardroom session",
  update: "Plan update",
  document: "Document review",
  conversation: "Conversation",
} as const;
export type RunKind = keyof typeof RUN_KINDS;
/** Jobs with a page of their own. Conversations show their own progress. */
export const WORK_KINDS: RunKind[] = ["plan", "boardroom", "update", "document"];

/** What a run works on. Which fields are used depends on its kind. */
export type RunInput = {
  /** The founder's preferences when the job started. */
  founder?: FounderContext;
  /** What the founder asked of one agent, at the same moment. */
  team?: Partial<Record<AgentId, FounderContext>>;
  conversationId?: string;
  question?: string;
  /** Boardroom: search the web before the debate. */
  research?: boolean;
  /** Boardroom: what the founder added when asking for more research. */
  note?: string;
  knowledgeId?: string;
  documentId?: string;
  /** Update: the agents that work again. */
  agents?: AgentId[];
  /** Boardroom: the advisers the founder chose. Otherwise the Project Manager chooses. */
  advisers?: AgentId[];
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
