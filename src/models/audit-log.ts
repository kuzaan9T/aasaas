import { type InferSchemaType, Schema, model, models, type Model } from "mongoose";

const auditLogSchema = new Schema(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true },
    /** The user who acted, or null when an agent or the system did. */
    userId: { type: Schema.Types.ObjectId, ref: "user", default: null },
    action: { type: String, required: true },
    detail: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditLogSchema.index({ workspaceId: 1, createdAt: -1 });

type AuditLog = InferSchemaType<typeof auditLogSchema>;
export const AuditLogModel = (models.AuditLog as Model<AuditLog>) ?? model("AuditLog", auditLogSchema);
