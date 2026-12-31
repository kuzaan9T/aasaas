import { readBody, workspaceRoute } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { financeChangeSchema, toBudget, toFigures } from "@/lib/information-schema";
import { checkFinances } from "@/lib/notifications";
import { logAction } from "@/lib/workspaces";
import { FinanceModel } from "@/models/finance";

export const PUT = workspaceRoute(async ({ request, user, workspace }) => {
  const { applied, ...form } = await readBody(request, financeChangeSchema);
  const outdated = new AppError(409, "Your figures have changed since you opened this page. Reload it to compare with the current figures.");
  if (applied && toBudget(applied.budgetBefore) !== (workspace.budgetCents ?? null)) throw outdated;
  const filter = { workspaceId: workspace._id, ...(applied && { updatedAt: new Date(applied.basedOn) }) };
  const saved = await FinanceModel.findOneAndUpdate(filter, { $set: toFigures(form) }, { upsert: !applied, returnDocument: "after", runValidators: true });
  if (!saved) throw outdated;
  if (applied) await workspace.set({ budgetCents: toBudget(applied.budget) }).save();
  await checkFinances(workspace);
  await logAction(workspace._id, user.id, applied ? "Applied a simulation to the financial figures" : "Changed the financial figures");
  return Response.json({ ok: true });
});
