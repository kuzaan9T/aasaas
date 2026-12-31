import mongoose, { type HydratedDocument, type Model, Schema, type Types } from "mongoose";
import type { Preferences, ProfileInput, Theme } from "@/lib/founder-schema";
import type { NotificationSettings } from "@/lib/notification-types";

export type Founder = {
  userId: Types.ObjectId;
  profile: ProfileInput;
  preferences: Preferences;
  notifications: NotificationSettings;
  theme: Theme;
  /** A small WebP picture, or null. */
  photo: Buffer | null;
  updatedAt: Date;
};

/** What a user tells about themselves. The login data itself belongs to Better Auth. */
const founderSchema = new Schema<Founder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "user", required: true, unique: true },
    profile: { type: Schema.Types.Mixed, default: null },
    preferences: { type: Schema.Types.Mixed, default: null },
    notifications: { type: Schema.Types.Mixed, default: null },
    theme: { type: String, default: "light" },
    photo: { type: Buffer, default: null },
  },
  { timestamps: true },
);

export type FounderDoc = HydratedDocument<Founder>;
export const FounderModel = (mongoose.models.Founder as Model<Founder>) ?? mongoose.model("Founder", founderSchema);
