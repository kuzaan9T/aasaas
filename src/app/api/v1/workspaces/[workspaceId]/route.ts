import { readBody, workspaceRoute } from "@/lib/api";
import { checkFinances } from "@/lib/notifications";
import { workspaceSchema } from "@/lib/workspace-schema";
import { deleteWorkspace, updateWorkspace } from "@/lib/workspaces";

export const PUT = workspaceRoute(async ({ request, user, workspace }) => {
  await updateWorkspace(workspace, user.id, await readBody(request, workspaceSchema));
  await checkFinances(workspace); // the budget may have changed
  return Response.json({ id: workspace.id });
});

export const DELETE = workspaceRoute(async ({ workspace }) => {
  await deleteWorkspace(workspace._id);
  return new Response(null, { status: 204 });
}, { whileArchived: true });
