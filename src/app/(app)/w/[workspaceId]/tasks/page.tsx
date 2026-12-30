import type { Metadata } from "next";
import { loadWorkspace } from "@/lib/load-workspace";
import { TaskModel } from "@/models/task";
import { NewTask, type TaskView, TaskItem } from "./task-item";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const tasks: TaskView[] = (await TaskModel.find({ workspaceId: workspace._id }).sort({ _id: 1 })).map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    priority: t.priority,
    status: t.status,
    milestone: t.milestone,
    dueDate: t.dueDate,
    dependsOn: t.dependsOn.map(String),
    origin: t.origin,
  }));
  const done = tasks.filter((t) => t.status === "completed").length;
  const milestones = [...new Set(tasks.map((t) => t.milestone))];
  return (
    <div className="max-w-3xl space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>{tasks.length === 0 ? "No tasks yet. Approve a plan or a Boardroom decision, or add your own." : `${done} of ${tasks.length} tasks completed`}</p>
      </div>
      <NewTask workspaceId={workspace.id} tasks={tasks} />
      {milestones.map((milestone) => {
        const group = tasks.filter((t) => t.milestone === milestone);
        return (
          <section key={milestone}>
            <h2 className="text-lg font-semibold break-words">
              {milestone || "Without a milestone"}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                {group.filter((t) => t.status === "completed").length} of {group.length} done
              </span>
            </h2>
            <ul className="mt-3 divide-y rounded-md border bg-card">
              {group.map((task) => <TaskItem key={task.id} workspaceId={workspace.id} task={task} tasks={tasks} />)}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
