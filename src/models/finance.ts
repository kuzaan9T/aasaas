import mongoose, { type HydratedDocument, type Model, Schema, type Types } from "mongoose";
import type { FinanceInputs } from "@/lib/finance";

export type Finance = FinanceInputs & { workspaceId: Types.ObjectId; updatedAt: Date };

/** The current financial plan of a business. Results are calculated when needed, never stored. */
const financeSchema = new Schema<Finance>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, unique: true },
    unitName: { type: String, required: true },
    priceCents: { type: Number, required: true, min: 0 },
    monthlyUnits: {
      conservative: { type: Number, required: true, min: 0 },
      base: { type: Number, required: true, min: 0 },
      optimistic: { type: Number, required: true, min: 0 },
    },
    costs: [
      {
        _id: false,
        label: { type: String, required: true },
        type: { type: String, enum: ["startup", "fixed", "variable"], required: true },
        amountCents: { type: Number, required: true, min: 0 },
        basis: { type: String, enum: ["source", "founder", "assumption", "actual"], required: true },
        sourceRefs: { type: [String], default: [] },
      },
    ],
  },
  { timestamps: true },
);

export type FinanceDoc = HydratedDocument<Finance>;
export const FinanceModel = (mongoose.models.Finance as Model<Finance>) ?? mongoose.model("Finance", financeSchema);

/** Database record -> plain values for calculations. */
export function toFinanceInputs(doc: FinanceDoc): FinanceInputs {
  const { unitName, priceCents, monthlyUnits, costs } = doc.toObject();
  return { unitName, priceCents, monthlyUnits, costs };
}
