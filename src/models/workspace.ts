import mongoose, { type InferSchemaType, type HydratedDocument, type Model, Schema } from "mongoose";
import { CURRENCIES, STAGES } from "@/lib/workspace-schema";

const workspaceSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "user", required: true, index: true },
    name: { type: String, required: true },
    idea: { type: String, required: true },
    stage: { type: String, enum: Object.keys(STAGES) as (keyof typeof STAGES)[], required: true },
    industry: { type: String, default: "" },
    country: { type: String, default: "" },
    city: { type: String, default: "" },
    currency: { type: String, enum: CURRENCIES, required: true },
    /** Whole cents. null means the founder has not given a budget. */
    budgetCents: { type: Number, default: null, min: 0 },
    targetCustomers: { type: String, default: "" },
    goals: { type: String, default: "" },
    /** Set while the founder has put the business aside. It can be read, but not changed. */
    archivedAt: { type: Date, default: null },
    constraints: { type: String, default: "" },
  },
  { timestamps: true },
);

type Workspace = InferSchemaType<typeof workspaceSchema>;
export type WorkspaceDoc = HydratedDocument<Workspace>;
export const WorkspaceModel = (mongoose.models.Workspace as Model<Workspace>) ?? mongoose.model("Workspace", workspaceSchema);
