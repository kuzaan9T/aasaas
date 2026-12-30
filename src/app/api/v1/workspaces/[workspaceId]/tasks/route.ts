import { readBody, workspaceRoute } from "@/lib/api";
import { taskSchema } from "@/lib/task-schema";
import { saveTask } from "@/lib/tasks";

export const POST = workspaceRoute(async ({ request, workspace }) => {
  const task = await saveTask(workspace._id, await readBody(request, taskSchema));
  return Response.json({ id: task.id }, { status: 201 });
});
