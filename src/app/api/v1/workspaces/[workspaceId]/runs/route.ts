import { startPlan } from "@/engine/workflows";
import { workspaceRoute } from "@/lib/api";
import { logAction } from "@/lib/workspaces";

/** Starts the business plan. */
export const POST = workspaceRoute(async ({ user, workspace }) => {
  const run = await startPlan(workspace, user.id);
  await logAction(workspace._id, user.id, "Asked the team for a business plan");
  return Response.json({ id: run.id }, { status: 201 });
});
