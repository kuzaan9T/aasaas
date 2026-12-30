import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";

/** One paid request. Amounts are millionths of a dollar. */
const usageSchema = new Schema(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    runId: { type: Schema.Types.ObjectId, ref: "Run", required: true, index: true },
    service: { type: String, required: true },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    reservedMicros: { type: Number, required: true },
    /** null until the request has finished. A crash leaves it null and the reservation stays spent. */
    costMicros: { type: Number, default: null },
  },
  { timestamps: true },
);

/** A running total, for example "ai-day:2027-01-02". Compared and increased in one operation. */
const counterSchema = new Schema({ _id: { type: String, required: true }, value: { type: Number, default: 0 } });

type Usage = InferSchemaType<typeof usageSchema>;
type Counter = InferSchemaType<typeof counterSchema>;
export const UsageModel = (mongoose.models.Usage as Model<Usage>) ?? mongoose.model("Usage", usageSchema);
export const CounterModel = (mongoose.models.Counter as Model<Counter>) ?? mongoose.model("Counter", counterSchema);
