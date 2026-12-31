import mongoose, { type Model, Schema, type Types } from "mongoose";
import type { NotificationType } from "@/lib/notification-types";

export type Notification = {
  userId: Types.ObjectId;
  /** null for messages about the account. */
  workspaceId: Types.ObjectId | null;
  /** Names the event. Unique, so one event can never be announced twice. */
  key: string;
  type: NotificationType;
  title: string;
  body: string;
  /** A page of this application. */
  href: string;
  readAt: Date | null;
  createdAt: Date;
};

const KEEP_SECONDS = 90 * 24 * 60 * 60;

const notificationSchema = new Schema<Notification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "user", required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", default: null, index: true },
    key: { type: String, required: true, unique: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, default: "" },
    href: { type: String, required: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: KEEP_SECONDS }); // the database removes old ones itself

export const NotificationModel = (mongoose.models.Notification as Model<Notification>) ?? mongoose.model("Notification", notificationSchema);
