import { z } from "zod";

export const PRIORITIES = ["high", "medium", "low"] as const;
export const TASK_STATUSES = {
  todo: "To do",
  in_progress: "In progress",
  blocked: "Blocked",
  completed: "Completed",
} as const;

export const taskSchema = z.object({
  title: z.string().trim().min(3, "Enter a title").max(200),
  description: z.string().trim().max(2000),
  priority: z.enum(PRIORITIES),
  status: z.enum(Object.keys(TASK_STATUSES) as [keyof typeof TASK_STATUSES]),
  milestone: z.string().trim().max(100),
  dueDate: z.union([z.literal(""), z.iso.date("Enter a valid date")]),
  dependsOn: z.array(z.string().regex(/^[a-f0-9]{24}$/)).max(20),
});
export type TaskInput = z.infer<typeof taskSchema>;
/** A task as the pages show it. */
export type TaskView = TaskInput & { id: string; origin: string };
