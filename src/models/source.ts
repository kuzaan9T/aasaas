import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";

/** A web page that a search really returned. Agents can cite only these. */
const sourceSchema = new Schema({
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true },
    runId: { type: Schema.Types.ObjectId, ref: "Run", required: true },
    /** Short name used in reports, for example "S3". */
    ref: { type: String, required: true },
    url: { type: String, required: true },
    title: { type: String, required: true },
    excerpt: { type: String, default: "" },
    query: { type: String, required: true },
    publishedAt: { type: String, default: null },
    retrievedAt: { type: Date, default: () => new Date() },
});
sourceSchema.index({ workspaceId: 1, url: 1 }, { unique: true });
sourceSchema.index({ workspaceId: 1, ref: 1 }, { unique: true });

export type Source = InferSchemaType<typeof sourceSchema>;
export const SourceModel = (mongoose.models.Source as Model<Source>) ?? mongoose.model("Source", sourceSchema);
