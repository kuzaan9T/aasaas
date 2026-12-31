import { readBody, workspaceRoute } from "@/lib/api";
import { newConversationSchema, topicSchema } from "@/lib/chat-schema";
import { findByTopic, startConversation, viewConversation } from "@/lib/conversations";
import { AppError } from "@/lib/errors";
import { getTeam, nameOf } from "@/lib/team";
import { loadTopic } from "@/lib/topics";

/** Opens "Ask more": the earlier conversation about this item, or who will answer the first question. */
export const GET = workspaceRoute(async ({ request, user, workspace }) => {
  const topic = topicSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!topic.success) throw new AppError(422, "This item could not be opened.");
  const existing = await findByTopic(workspace._id, topic.data);
  if (existing) return Response.json({ conversation: await viewConversation(workspace, user.id, existing) });
  const { agent, label } = await loadTopic(workspace._id, topic.data);
  return Response.json({ conversation: null, agent, agentName: nameOf(agent, (await getTeam(user.id))[agent]), label });
});

export const POST = workspaceRoute(async ({ request, user, workspace }) => {
  const conversation = await startConversation(workspace, user.id, await readBody(request, newConversationSchema));
  return Response.json({ id: conversation.id }, { status: 201 });
});
