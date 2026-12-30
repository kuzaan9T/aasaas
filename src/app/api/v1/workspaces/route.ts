import { apiRoute, readBody } from "@/lib/api";
import { workspaceSchema } from "@/lib/workspace-schema";
import { createWorkspace } from "@/lib/workspaces";

export const POST = apiRoute(async ({ request, user }) => {
  const workspace = await createWorkspace(user.id, await readBody(request, workspaceSchema));
  return Response.json({ id: workspace.id }, { status: 201 });
});
