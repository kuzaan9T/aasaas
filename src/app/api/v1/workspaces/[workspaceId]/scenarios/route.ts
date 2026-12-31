import { readBody, workspaceRoute } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { scenarioSchema, toBudget, toFigures } from "@/lib/information-schema";
import { MAX_SCENARIOS } from "@/lib/simulation";
import { ScenarioModel } from "@/models/scenario";

/** Keeps a simulation to compare it later. The real figures do not change. */
export const POST = workspaceRoute(async ({ request, workspace }) => {
  const { name, budget, ...form } = await readBody(request, scenarioSchema);
  const workspaceId = workspace._id;
  if ((await ScenarioModel.countDocuments({ workspaceId })) >= MAX_SCENARIOS) {
    throw new AppError(409, `You can keep up to ${MAX_SCENARIOS} scenarios. Delete one before saving another.`);
  }
  const { id } = await ScenarioModel.create({ workspaceId, name, figures: toFigures(form), budgetCents: toBudget(budget) });
  return Response.json({ id }, { status: 201 });
});
