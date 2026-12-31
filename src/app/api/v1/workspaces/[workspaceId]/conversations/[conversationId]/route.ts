import { z } from "zod";
import { readBody, requireId, workspaceRoute } from "@/lib/api";
import { messageSchema } from "@/lib/chat-schema";
import { continueConversation, deleteConversation, findConversation, viewConversation } from "@/lib/conversations";

type Params = { workspaceId: string; conversationId: string };

export const GET = workspaceRoute<Params>(async ({ params, user, workspace }) => {
  const conversation = await findConversation(workspace._id, requireId(params.conversationId));
  return Response.json(await viewConversation(workspace, user.id, conversation));
});

export const POST = workspaceRoute<Params>(async ({ request, params, user, workspace }) => {
  const conversation = await findConversation(workspace._id, requireId(params.conversationId));
  const { text } = await readBody(request, messageSchema);
  await continueConversation(workspace, user.id, conversation, text);
  return Response.json({ id: conversation.id }, { status: 201 });
});

const titleSchema = z.object({ title: z.string().trim().min(2, "Enter a name").max(120, "Use at most 120 characters") });
export const PUT = workspaceRoute<Params>(async ({ request, params, workspace }) => {
  const conversation = await findConversation(workspace._id, requireId(params.conversationId));
  await conversation.set(await readBody(request, titleSchema)).save({ timestamps: false });
  return Response.json({ id: conversation.id });
});

export const DELETE = workspaceRoute<Params>(async ({ params, workspace }) => {
  await deleteConversation(await findConversation(workspace._id, requireId(params.conversationId)));
  return new Response(null, { status: 204 });
});
