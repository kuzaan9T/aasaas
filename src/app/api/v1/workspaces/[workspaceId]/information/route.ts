import { addInformation } from "@/engine/workflows";
import { readBody, workspaceRoute } from "@/lib/api";
import { informationSchema } from "@/lib/information-schema";
import { logAction } from "@/lib/workspaces";

export const POST = workspaceRoute(async ({ request, user, workspace }) => {
  const info = await readBody(request, informationSchema);
  const run = await addInformation(workspace, user.id, info);
  await logAction(workspace._id, user.id, "Added new information", info.title);
  return Response.json({ runId: run?.id ?? null }, { status: 201 });
});
