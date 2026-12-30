import { z } from "zod";
import { startBoardroom } from "@/engine/workflows";
import { readBody, workspaceRoute } from "@/lib/api";
import { logAction } from "@/lib/workspaces";

const questionSchema = z.object({
  question: z.string().trim().min(10, "Ask your question in at least 10 characters").max(500, "Use at most 500 characters"),
  research: z.boolean(),
});

export const POST = workspaceRoute(async ({ request, user, workspace }) => {
  const input = await readBody(request, questionSchema);
  const run = await startBoardroom(workspace, user.id, input);
  await logAction(workspace._id, user.id, "Opened a Boardroom session", input.question);
  return Response.json({ id: run.id }, { status: 201 });
});
