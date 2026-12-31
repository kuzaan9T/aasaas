import sharp from "sharp";
import { FounderModel } from "@/models/founder";
import { connectDb } from "./db";
import { AppError } from "./errors";
import { type FounderContext, NO_PREFERENCES, type Preferences, type ProfileInput, describeFounder } from "./founder-schema";

const NO_PROFILE: ProfileInput = { country: "", city: "", profession: "", bio: "", timeZone: "", currency: "" };
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** Always loaded with the user id of the session. Missing fields get their empty value. */
export async function getFounder(userId: string) {
  await connectDb();
  const saved = await FounderModel.findOne({ userId }).select("profile preferences updatedAt").lean();
  const hasPhoto = Boolean(await FounderModel.exists({ userId, photo: { $ne: null } }));
  return {
    profile: { ...NO_PROFILE, ...saved?.profile },
    preferences: { ...NO_PREFERENCES, ...saved?.preferences },
    /** Changes with every saved photo, so the browser never shows an old one. */
    photoUrl: hasPhoto ? `/api/v1/account/photo?v=${saved?.updatedAt.getTime()}` : null,
  };
}

export async function saveFounder(userId: string, change: { profile?: ProfileInput; preferences?: Preferences; photo?: Buffer | null }) {
  await connectDb();
  await FounderModel.updateOne({ userId }, { $set: change }, { upsert: true });
}

/** Removes everything a user told about themselves. Businesses are deleted separately. */
export async function deleteFounder(userId: string) {
  await connectDb();
  await FounderModel.deleteOne({ userId });
}

/** A copy for one job, so that changing preferences during a job cannot mix two versions. */
export async function founderContext(userId: string): Promise<FounderContext | undefined> {
  const { profile, preferences } = await getFounder(userId);
  return describeFounder(preferences, profile) ?? undefined;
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
