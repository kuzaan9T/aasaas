import type { Types } from "mongoose";
import type { SourceLinks } from "@/components/claims";
import { SourceModel } from "@/models/source";

export async function sourceLinks(workspaceId: Types.ObjectId): Promise<SourceLinks> {
  const sources = await SourceModel.find({ workspaceId }).select("ref url title").lean();
  return Object.fromEntries(sources.map(({ ref, url, title }) => [ref, { url, title }]));
}

export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" });
