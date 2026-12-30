import mongoose, { type HydratedDocument, type InferSchemaType, type Model, Schema } from "mongoose";
import { PRIORITIES, TASK_STATUSES } from "@/lib/task-schema";

const taskSchema = new Schema(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    /** Set when an approved proposal created the task. Unique, so it cannot be created twice. */
    originKey: { type: String },
    origin: { type: String, default: "Added by you" },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    priority: { type: String, enum: PRIORITIES, required: true },
    status: { type: String, enum: Object.keys(TASK_STATUSES) as (keyof typeof TASK_STATUSES)[], default: "todo" },
    milestone: { type: String, default: "" },
    dueDate: { type: String, default: "" },
    dependsOn: [{ type: Schema.Types.ObjectId, ref: "Task" }],
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
taskSchema.index({ originKey: 1 }, { unique: true, partialFilterExpression: { originKey: { $type: "string" } } });

type Task = InferSchemaType<typeof taskSchema>;
export type TaskDoc = HydratedDocument<Task>;
export const TaskModel = (mongoose.models.Task as Model<Task>) ?? mongoose.model("Task", taskSchema);
