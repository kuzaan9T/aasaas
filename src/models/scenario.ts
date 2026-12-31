import mongoose, { type Model, Schema, type Types } from "mongoose";
import type { FinanceInputs } from "@/lib/finance";

export type Scenario = {
  workspaceId: Types.ObjectId;
  name: string;
  /** A complete copy of the simulated figures. The real ones stay in "finances". */
  figures: FinanceInputs;
  budgetCents: number | null;
  createdAt: Date;
};

const scenarioSchema = new Schema<Scenario>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true },
    name: { type: String, required: true },
    figures: { type: Schema.Types.Mixed, required: true },
    budgetCents: { type: Number, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
scenarioSchema.index({ workspaceId: 1, createdAt: -1 });

export const ScenarioModel = (mongoose.models.Scenario as Model<Scenario>) ?? mongoose.model("Scenario", scenarioSchema);
