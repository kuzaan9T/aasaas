import type { Types } from "mongoose";
import { MemoryModel } from "@/models/memory";
import type { MemoryScope } from "./chat-schema";
import { connectDb } from "./db";
import { AppError } from "./errors";

const MAX_MEMORIES = 100;
/** The newest ones that an agent receives, so that the question itself stays the main thing. */
const MAX_IN_CONTEXT = 30;

export async function listMemories(userId: string) {
  await connectDb();
  return MemoryModel.find({ userId }).sort({ createdAt: -1 }).limit(MAX_MEMORIES * 2).lean();
}

/** What was confirmed and belongs here: about the founder, this business and this conversation. Never another business. */
export async function rememberedFor(userId: string, workspaceId: Types.ObjectId, conversationId?: Types.ObjectId) {
  const found = await MemoryModel.find({
    userId,
    status: "confirmed",
    $or: [{ scope: "personal" }, { scope: "business", workspaceId }, ...(conversationId ? [{ scope: "conversation" as const, conversationId }] : [])],
  }).sort({ createdAt: -1 }).limit(MAX_IN_CONTEXT).lean();
  return found.map((m) => m.text);
}

export async function addMemory(userId: string, memory: { text: string; scope: MemoryScope; workspaceId: Types.ObjectId | null }) {
  await connectDb();
  await requireRoom(userId);
  return MemoryModel.create({ ...memory, userId, status: "confirmed" });
}

/** Changes the text or confirms a suggestion. */
export async function updateMemory(userId: string, id: string, change: { text?: string; confirm?: boolean }) {
  await connectDb();
  if (change.confirm) await requireRoom(userId);
  const set = { ...(change.text !== undefined && { text: change.text }), ...(change.confirm && { status: "confirmed" as const }) };
  const saved = await MemoryModel.updateOne({ _id: id, userId }, { $set: set });
  if (saved.matchedCount === 0) throw new AppError(404, "This memory could not be found.");
}

async function requireRoom(userId: string) {
  if ((await MemoryModel.countDocuments({ userId, status: "confirmed" })) >= MAX_MEMORIES) {
    throw new AppError(409, `You can keep up to ${MAX_MEMORIES} memories. Delete one before adding another.`);
  }
}

export async function deleteMemory(userId: string, id: string) {
  await connectDb();
  const deleted = await MemoryModel.deleteOne({ _id: id, userId });
  if (deleted.deletedCount === 0) throw new AppError(404, "This memory could not be found.");
}
