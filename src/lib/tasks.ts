import { isValidObjectId, type Types } from "mongoose";
import { type TaskDoc, TaskModel } from "@/models/task";
import { AppError } from "./errors";
import type { TaskInput, TaskView } from "./task-schema";

export async function listTasks(workspaceId: Types.ObjectId): Promise<TaskView[]> {
  return (await TaskModel.find({ workspaceId }).sort({ _id: 1 })).map(({ id, title, description, priority, status, milestone, dueDate, dependsOn, origin }) => ({
    id, title, description, priority, status, milestone, dueDate, dependsOn: dependsOn.map(String), origin,
  }));
}

export async function requireTask(workspaceId: Types.ObjectId, taskId: string) {
  const task = isValidObjectId(taskId) ? await TaskModel.findOne({ _id: taskId, workspaceId }) : null;
  if (!task) throw new AppError(404, "This task could not be found.");
  return task;
}

export async function saveTask(workspaceId: Types.ObjectId, input: TaskInput, task?: TaskDoc) {
  const target = task ?? new TaskModel({ workspaceId });
  const tasks = await TaskModel.find({ workspaceId });
  const byId = new Map(tasks.map((t) => [t.id as string, t]));
  if (input.dependsOn.some((id) => !byId.has(id))) throw new AppError(422, "A prerequisite task could not be found.");
  if (dependsOnItself(target.id, input.dependsOn, byId)) {
    throw new AppError(422, "These tasks cannot depend on each other.");
  }
  const open = input.dependsOn.map((id) => byId.get(id)).find((t) => t && t.status !== "completed");
  if (input.status === "completed" && open) throw new AppError(409, `Complete "${open.title}" first.`);

  const completedAt = input.status === "completed" ? (target.completedAt ?? new Date()) : null;
  target.set({ ...input, completedAt });
  return target.save();
}

function dependsOnItself(id: string, dependsOn: string[], byId: Map<string, TaskDoc>) {
  const seen = new Set<string>();
  const queue = [...dependsOn];
  for (let next = queue.pop(); next; next = queue.pop()) {
    if (next === id) return true;
    if (!seen.has(next)) queue.push(...(byId.get(next)?.dependsOn.map(String) ?? []));
    seen.add(next);
  }
  return false;
}

export async function deleteTask(task: TaskDoc) {
  await TaskModel.updateMany({ workspaceId: task.workspaceId }, { $pull: { dependsOn: task._id } });
  await task.deleteOne();
}
