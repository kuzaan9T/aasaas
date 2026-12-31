import type { Types } from "mongoose";
import sharp from "sharp";
import { AgentSettingModel } from "@/models/agent-setting";
import { FounderModel } from "@/models/founder";
import { MemoryModel } from "@/models/memory";
import { NotificationModel } from "@/models/notification";
import { connectDb } from "./db";
import { AppError } from "./errors";
import { type FounderContext, NO_PREFERENCES, type Preferences, type ProfileInput, type Theme, describeFounder } from "./founder-schema";
import { rememberedFor } from "./memory";
import type { NotificationSettings } from "./notification-types";
import { teamContext } from "./team";

const NO_PROFILE: ProfileInput = { country: "", city: "", profession: "", bio: "", timeZone: "", currency: "" };
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** Always loaded with the user id of the session. Missing fields get their empty value. */
export async function getFounder(userId: string) {
  await connectDb();
  const saved = await FounderModel.findOne({ userId }).select("profile preferences theme updatedAt").lean();
  const hasPhoto = Boolean(await FounderModel.exists({ userId, photo: { $ne: null } }));
  return {
    profile: { ...NO_PROFILE, ...saved?.profile },
    preferences: { ...NO_PREFERENCES, ...saved?.preferences },
    theme: saved?.theme ?? "light",
    /** Changes with every saved photo, so the browser never shows an old one. */
    photoUrl: hasPhoto ? `/api/v1/account/photo?v=${saved?.updatedAt.getTime()}` : null,
  };
}

export async function saveFounder(userId: string, change: { profile?: ProfileInput; preferences?: Preferences; notifications?: NotificationSettings; theme?: Theme; photo?: Buffer | null }) {
  await connectDb();
  await FounderModel.updateOne({ userId }, { $set: change }, { upsert: true });
}

/** Removes everything a user told about themselves. Businesses are deleted separately. */
export async function deleteFounder(userId: string) {
  await connectDb();
  await Promise.all([FounderModel.deleteOne({ userId }), AgentSettingModel.deleteMany({ userId }), MemoryModel.deleteMany({ userId }), NotificationModel.deleteMany({ userId })]);
}

/** What the agents know about the founder: preferences and confirmed memories. Nothing when the founder switched it off. */
export async function founderContext(userId: string, workspaceId: Types.ObjectId, conversationId?: Types.ObjectId): Promise<FounderContext | undefined> {
  const { profile, preferences } = await getFounder(userId);
  if (!preferences.enabled) return undefined;
  const remembered = await rememberedFor(userId, workspaceId, conversationId);
  const known = { ...describeFounder(preferences, profile), ...(remembered.length > 0 && { remembered }) };
  return Object.keys(known).length > 0 ? known : undefined;
}

/** A copy for one job, so that changing a setting during a job cannot mix two versions. */
export async function personalInput(userId: string, workspaceId: Types.ObjectId, conversationId?: Types.ObjectId) {
  const [founder, team] = await Promise.all([founderContext(userId, workspaceId, conversationId), teamContext(userId)]);
  return { founder, team };
}

/** Draws the picture again as a small WebP. This refuses other files and drops hidden data such as the location. */
export async function preparePhoto(bytes: Buffer): Promise<Buffer> {
  try {
    const image = sharp(bytes, { limitInputPixels: 50_000_000 });
    const { format } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) throw new Error("other format");
    return await image.rotate().resize(256, 256, { fit: "cover" }).webp({ quality: 82 }).toBuffer();
  } catch {
    throw new AppError(422, "This photo could not be read. Use a JPG, PNG or WebP file.");
  }
}
