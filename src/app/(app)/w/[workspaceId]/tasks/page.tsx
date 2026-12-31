import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { loadWorkspace } from "@/lib/load-workspace";
import { TaskModel } from "@/models/task";
import { NewTask, type TaskView, TaskItem } from "./task-item";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage({ params, searchParams }: { params: Promise<{ workspaceId: string }>; searchParams: Promise<{ new?: string }> }) {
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
    <div className="max-w-4xl">
      <PageTitle title="Tasks">
        {tasks.length === 0 ? "No tasks yet. Tasks are created when you approve a plan or a Boardroom recommendation. You can also add your own." : `${done} of ${tasks.length} tasks completed`}
      </PageTitle>
      {tasks.length > 0 && (
        <div aria-hidden="true" className="-mt-4 mb-8 flex h-2.5 gap-1">
          {tasks.map((t, i) => <span key={t.id} className={`flex-1 rounded-full ${i < done ? "bg-primary" : "bg-secondary"}`} />)}
        </div>
      )}
      <NewTask workspaceId={workspace.id} tasks={tasks} startOpen={"new" in (await searchParams)} />
      {milestones.map((milestone) => {
        const group = tasks.filter((t) => t.milestone === milestone);
        return (
          <section key={milestone} className="mt-12">
            <h2 className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-foreground/80 pb-3 text-xl font-semibold break-words">
              {milestone || "No milestone"}
              <span className="text-sm font-normal text-muted-foreground">
                {group.filter((t) => t.status === "completed").length} of {group.length} completed
              </span>
            </h2>
            <ul className="divide-y">
              {group.map((task) => <TaskItem key={task.id} workspaceId={workspace.id} task={task} tasks={tasks} />)}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
