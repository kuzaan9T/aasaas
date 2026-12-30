import mongoose, { type HydratedDocument, type InferSchemaType, type Model, Schema } from "mongoose";

/** An uploaded file. Only its text is kept, never the file itself. */
const documentSchema = new Schema(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, required: true },
    type: { type: String, enum: ["pdf", "txt", "csv"], required: true },
    sizeBytes: { type: Number, required: true },
    text: { type: String, default: "" },
    /** What the AI read in the text. The founder checks it before it is used. */
    extracted: { type: Schema.Types.Mixed, default: null },
    confirmedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

type StoredDocument = InferSchemaType<typeof documentSchema>;
export type DocumentDoc = HydratedDocument<StoredDocument>;
export const DocumentModel =
  (mongoose.models.Document as Model<StoredDocument>) ?? mongoose.model("Document", documentSchema);
