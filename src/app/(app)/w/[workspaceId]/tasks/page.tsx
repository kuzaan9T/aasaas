import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/page-title";
import { Tabs } from "@/components/tabs";
import { loadWorkspace } from "@/lib/load-workspace";
import { listTasks } from "@/lib/tasks";
import { NewTask, TaskItem } from "./task-item";

export const metadata: Metadata = { title: "Tasks" };

const FILTERS = { open: "To do", completed: "Completed", all: "All" } as const;

type Props = { params: Promise<{ workspaceId: string }>; searchParams: Promise<{ new?: string; show?: string }> };

export default async function TasksPage({ params, searchParams }: Props) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const query = await searchParams;
  const tasks = await listTasks(workspace._id);
  const done = tasks.filter((t) => t.status === "completed").length;
  const filter = query.show === "completed" || query.show === "all" ? query.show : "open";
  const shown = tasks.filter((t) => filter === "all" || (t.status === "completed") === (filter === "completed"));
  const milestones = [...new Set(shown.map((t) => t.milestone))];
  const base = `/w/${workspace.id}`;
  return (
    <div className="max-w-4xl">
      <Tabs label="Tasks and risks" items={[[`${base}/tasks`, "Tasks"], [`${base}/risks`, "Risks"]]} />
      <PageTitle title="Tasks" action={<NewTask workspaceId={workspace.id} tasks={tasks} startOpen={"new" in query} />}>
        {tasks.length === 0 ? "No tasks yet. Tasks are created when you approve a plan or a Boardroom recommendation. You can also add your own." : `${done} of ${tasks.length} tasks completed`}
      </PageTitle>
      {tasks.length > 0 && (
        <nav aria-label="Show tasks" className="flex flex-wrap gap-2">
          {Object.entries(FILTERS).map(([key, label]) => (
            <Link key={key} href={key === "open" ? `${base}/tasks` : `${base}/tasks?show=${key}`} scroll={false} aria-current={key === filter ? "true" : undefined} className="chip">
              {label}
            </Link>
          ))}
        </nav>
      )}
      {tasks.length > 0 && shown.length === 0 && <p className="mt-8">{filter === "open" ? "Everything is done. Well done!" : "No tasks have been completed yet."}</p>}
      {milestones.map((milestone) => (
        <section key={milestone} className="mt-10">
          <h2 className="border-b pb-3 text-xl font-semibold break-words">{milestone || "Other tasks"}</h2>
          <ul className="divide-y">
            {shown.filter((t) => t.milestone === milestone).map((task) => <TaskItem key={task.id} workspaceId={workspace.id} task={task} tasks={tasks} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}
