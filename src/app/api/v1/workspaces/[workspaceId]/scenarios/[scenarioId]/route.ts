import { requireId, workspaceRoute } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { ScenarioModel } from "@/models/scenario";

export const DELETE = workspaceRoute<{ workspaceId: string; scenarioId: string }>(async ({ params, workspace }) => {
  const deleted = await ScenarioModel.deleteOne({ _id: requireId(params.scenarioId), workspaceId: workspace._id });
  if (deleted.deletedCount === 0) throw new AppError(404, "This scenario could not be found.");
  return new Response(null, { status: 204 });
});
