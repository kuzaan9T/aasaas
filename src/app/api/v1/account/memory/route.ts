import { z } from "zod";
import { apiRoute, readBody } from "@/lib/api";
import { memoryText } from "@/lib/chat-schema";
import { addMemory } from "@/lib/memory";
import { requireWorkspace } from "@/lib/workspaces";

/** `workspaceId` is empty for something about the founder. */
const newMemorySchema = z.object({ text: memoryText, workspaceId: z.string().max(24) });

export const POST = apiRoute(async ({ request, user }) => {
  const { text, workspaceId } = await readBody(request, newMemorySchema);
  const workspace = workspaceId ? await requireWorkspace(workspaceId, user.id) : null;
  const memory = await addMemory(user.id, { text, scope: workspace ? "business" : "personal", workspaceId: workspace?._id ?? null });
  return Response.json({ id: memory.id }, { status: 201 });
});
