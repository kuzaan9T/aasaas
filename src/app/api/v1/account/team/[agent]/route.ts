import { apiRoute, readBody } from "@/lib/api";
import { agentId, agentSettingSchema } from "@/lib/chat-schema";
import { AppError } from "@/lib/errors";
import { resetAgent, saveAgent } from "@/lib/team";

type Params = { agent: string };
function requireAgent(id: string) {
  const agent = agentId.safeParse(id);
  if (!agent.success) throw new AppError(404, "This agent could not be found.");
  return agent.data;
}

export const PUT = apiRoute<Params>(async ({ request, user, params }) => {
  await saveAgent(user.id, requireAgent(params.agent), await readBody(request, agentSettingSchema));
  return Response.json({ ok: true });
});

export const DELETE = apiRoute<Params>(async ({ user, params }) => {
  await resetAgent(user.id, requireAgent(params.agent));
  return new Response(null, { status: 204 });
});
