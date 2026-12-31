import { readBody, workspaceRoute } from "@/lib/api";
import { financeSchema } from "@/lib/information-schema";
import { parseMoney } from "@/lib/money";
import { checkFinances } from "@/lib/notifications";
import { logAction } from "@/lib/workspaces";
import { FinanceModel } from "@/models/finance";

export const PUT = workspaceRoute(async ({ request, user, workspace }) => {
  const { unitName, price, monthlyUnits, costs } = await readBody(request, financeSchema);
  const finance = {
    unitName,
    monthlyUnits,
    priceCents: parseMoney(price) ?? 0,
    costs: costs.map(({ amount, ...cost }) => ({ ...cost, amountCents: parseMoney(amount) ?? 0 })),
  };
  await FinanceModel.findOneAndUpdate({ workspaceId: workspace._id }, { $set: finance }, { upsert: true, runValidators: true });
  await checkFinances(workspace);
  await logAction(workspace._id, user.id, "Changed the financial figures");
  return Response.json({ ok: true });
});
