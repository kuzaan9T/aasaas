import { z } from "zod";
import { apiRoute, readBody, requireId } from "@/lib/api";
import { memoryText } from "@/lib/chat-schema";
import { deleteMemory, updateMemory } from "@/lib/memory";

type Params = { memoryId: string };

export const PUT = apiRoute<Params>(async ({ request, user, params }) => {
  await updateMemory(user.id, requireId(params.memoryId), await readBody(request, z.object({ text: memoryText.optional(), confirm: z.boolean().optional() })));
  return Response.json({ ok: true });
});

export const DELETE = apiRoute<Params>(async ({ user, params }) => {
  await deleteMemory(user.id, requireId(params.memoryId));
  return new Response(null, { status: 204 });
});
