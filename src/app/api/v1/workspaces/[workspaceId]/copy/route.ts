import { workspaceRoute } from "@/lib/api";
import { duplicateWorkspace } from "@/lib/workspaces";

export const POST = workspaceRoute(async ({ user, workspace }) => {
  const copy = await duplicateWorkspace(workspace, user.id);
  return Response.json({ id: copy.id }, { status: 201 });
}, { whileArchived: true });
