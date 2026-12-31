import { z } from "zod";
import { readBody, workspaceRoute } from "@/lib/api";
import { setArchived } from "@/lib/workspaces";

export const PUT = workspaceRoute(async ({ request, user, workspace }) => {
  const { archived } = await readBody(request, z.object({ archived: z.boolean() }));
  await setArchived(workspace, user.id, archived);
  return Response.json({ id: workspace.id });
}, { whileArchived: true });
