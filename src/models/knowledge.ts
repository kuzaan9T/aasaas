import mongoose, { type Model, Schema, type Types } from "mongoose";
import type { InformationKind } from "@/lib/information-schema";
import type { CostItem } from "@/lib/finance";

export type Knowledge = {
  workspaceId: Types.ObjectId;
  kind: InformationKind;
  title: string;
  details: string;
  costs: CostItem[];
  documentId: Types.ObjectId | null;
  createdAt: Date;
};

/** Something new the founder learned in the real world and confirmed. */
const knowledgeSchema = new Schema<Knowledge>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true },
    kind: { type: String, required: true },
    title: { type: String, required: true },
    details: { type: String, default: "" },
    costs: { type: Schema.Types.Mixed, default: [] },
    documentId: { type: Schema.Types.ObjectId, ref: "Document", default: null },
  },
  { timestamps: true },
);
knowledgeSchema.index({ workspaceId: 1, createdAt: -1 });

export const KnowledgeModel =
  (mongoose.models.Knowledge as Model<Knowledge>) ?? mongoose.model("Knowledge", knowledgeSchema);
