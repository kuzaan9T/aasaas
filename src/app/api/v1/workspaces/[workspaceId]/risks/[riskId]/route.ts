import { z } from "zod";
import { readBody, requireId, workspaceRoute } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { logAction } from "@/lib/workspaces";
import { RISK_STATUSES, RiskModel } from "@/models/risk";

const riskSchema = z.object({ status: z.enum(["open", "mitigated", "accepted"]) });

export const PUT = workspaceRoute<{ workspaceId: string; riskId: string }>(async ({ request, user, params, workspace }) => {
  const { status } = await readBody(request, riskSchema);
  const risk = await RiskModel.findOneAndUpdate(
    { _id: requireId(params.riskId), workspaceId: workspace._id },
    { $set: { status } },
  );
  if (!risk) throw new AppError(404, "This risk was not found.");
  await logAction(workspace._id, user.id, `Marked a risk as "${RISK_STATUSES[status].toLowerCase()}"`, risk.title);
  return Response.json({ id: risk.id });
});
