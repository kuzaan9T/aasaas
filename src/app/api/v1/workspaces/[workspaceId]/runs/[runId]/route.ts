import { z } from "zod";
import { cancelRun, completeFounderStep, retryRun } from "@/engine/engine";
import { readBody, requireId, workspaceRoute } from "@/lib/api";
import { approveReports, decide, rejectReports } from "@/lib/approvals";
import { countMessage, countRunStart } from "@/lib/budget";
import { AppError } from "@/lib/errors";
import { settleRunNotices } from "@/lib/notifications";
import { logAction } from "@/lib/workspaces";
import { RunModel } from "@/models/run";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("answer"), answers: z.array(z.string().trim().max(1000)).max(5) }),
  z.object({ action: z.literal("retry") }),
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("approve") }),
  z.object({ action: z.literal("reject") }),
  z.object({
    action: z.literal("decide"),
    choice: z.enum(["approved", "rejected", "deferred", "more_research"]),
    note: z.string().trim().max(1000),
  }),
]);

/** Everything a founder can do with a job. */
export const POST = workspaceRoute<{ workspaceId: string; runId: string }>(async ({ request, user, params, workspace }) => {
  const run = await RunModel.findOne({ _id: requireId(params.runId), workspaceId: workspace._id });
  if (!run) throw new AppError(404, "This job was not found.");
  const body = await readBody(request, actionSchema);
  const reviewsReports = run.kind === "plan" || run.kind === "update";
  if ((body.action === "decide" && run.kind !== "boardroom") || ((body.action === "approve" || body.action === "reject") && !reviewsReports)) {
    throw new AppError(409, "This action does not fit this job.");
  }

  let message: string | undefined; // what happened, in words for the founder
  switch (body.action) {
    case "answer": {
      const answers = run.questions.map((question, i) => ({ question, answer: body.answers[i] || "The founder does not know yet" }));
      if (!(await completeFounderStep(run._id, "answers", answers))) throw new AppError(409, "These questions were already answered.");
      break;
    }
    case "retry":
      await (run.kind === "conversation" ? countMessage(user.id) : countRunStart(user.id));
      await retryRun(run);
      break;
    case "cancel":
      await cancelRun(run);
      await logAction(workspace._id, user.id, "Cancelled a job");
      break;
    case "approve":
      message = await approveReports(workspace, run, user.id);
      break;
    case "reject":
      message = await rejectReports(workspace, run, user.id);
      break;
    case "decide": {
      const decided = await decide(workspace, run, user.id, body);
      await settleRunNotices(run.id);
      return Response.json({ id: decided.next?.id ?? run.id, message: decided.message });
    }
  }
  await settleRunNotices(run.id);
  return Response.json({ id: run.id, message });
});
