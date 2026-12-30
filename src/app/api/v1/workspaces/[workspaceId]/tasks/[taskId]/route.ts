import { readBody, workspaceRoute } from "@/lib/api";
import { taskSchema } from "@/lib/task-schema";
import { deleteTask, requireTask, saveTask } from "@/lib/tasks";
import { logAction } from "@/lib/workspaces";

type Params = { workspaceId: string; taskId: string };

export const PUT = workspaceRoute<Params>(async ({ request, user, params, workspace }) => {
  const task = await requireTask(workspace._id, params.taskId);
  const wasCompleted = task.status === "completed";
  const saved = await saveTask(workspace._id, await readBody(request, taskSchema), task);
  if (!wasCompleted && saved.status === "completed") await logAction(workspace._id, user.id, "Completed a task", saved.title);
  return Response.json({ id: saved.id });
});

export const DELETE = workspaceRoute<Params>(async ({ user, params, workspace }) => {
  const task = await requireTask(workspace._id, params.taskId);
  await deleteTask(task);
  await logAction(workspace._id, user.id, "Deleted a task", task.title);
  return new Response(null, { status: 204 });
});
