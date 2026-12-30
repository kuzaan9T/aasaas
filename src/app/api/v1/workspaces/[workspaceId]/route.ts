import { apiRoute, readBody } from "@/lib/api";
import { workspaceSchema } from "@/lib/workspace-schema";
import { deleteWorkspace, requireWorkspace, updateWorkspace } from "@/lib/workspaces";

type Params = { workspaceId: string };

export const PUT = apiRoute<Params>(async ({ request, user, params }) => {
  const workspace = await requireWorkspace(params.workspaceId, user.id);
  await updateWorkspace(workspace, user.id, await readBody(request, workspaceSchema));
  return Response.json({ id: workspace.id });
});

export const DELETE = apiRoute<Params>(async ({ user, params }) => {
  const workspace = await requireWorkspace(params.workspaceId, user.id);
  await deleteWorkspace(workspace._id);
  return new Response(null, { status: 204 });
});
