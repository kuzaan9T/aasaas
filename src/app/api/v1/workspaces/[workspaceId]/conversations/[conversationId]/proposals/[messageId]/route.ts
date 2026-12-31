import { z } from "zod";
import { readBody, requireId, workspaceRoute } from "@/lib/api";
import { findConversation, resolveProposal } from "@/lib/conversations";

type Params = { workspaceId: string; conversationId: string; messageId: string };

/** The founder's decision about new figures. The only way a conversation can change the finances. */
export const POST = workspaceRoute<Params>(async ({ request, params, user, workspace }) => {
  const conversation = await findConversation(workspace._id, requireId(params.conversationId));
  const { approve } = await readBody(request, z.object({ approve: z.boolean() }));
  await resolveProposal(workspace, user.id, conversation, requireId(params.messageId), approve);
  return Response.json({ id: conversation.id });
});
