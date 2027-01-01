"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { Notice } from "@/components/notice";
import { useAction } from "@/components/use-action";
import { formatDate } from "@/lib/format-date";
import type { TaskView } from "@/lib/task-schema";

/** At most three tasks. A completed one stays for a moment, so that a wrong click can be undone. */
export function Priorities({ workspaceId, tasks, today }: { workspaceId: string; tasks: TaskView[]; today: string }) {
  const { busy, error, run } = useAction();
  const [finished, setFinished] = useState<TaskView[]>([]);
  const isDone = (task: TaskView) => finished.some((t) => t.id === task.id);
  const shown = [...finished, ...tasks.filter((t) => !isDone(t))].slice(0, Math.max(3, finished.length));

  async function set(task: TaskView, completed: boolean) {
    const saved = await run("PUT", `/api/v1/workspaces/${workspaceId}/tasks/${task.id}`, { ...task, status: completed ? "completed" : task.status });
    if (saved) setFinished((all) => (completed ? [...all, task] : all.filter((t) => t.id !== task.id)));
  }

  return (
    <>
      <ul className="divide-y border-b">
        {shown.map((task) => {
          const done = isDone(task);
          const late = task.dueDate !== "" && task.dueDate < today;
          return (
            <li key={task.id} className="flex min-h-13 items-center gap-1">
              <button type="button" disabled={busy} aria-label={done ? `Reopen ${task.title}` : `Complete ${task.title}`} onClick={() => set(task, !done)} className="group -ml-2.5 grid size-11 shrink-0 cursor-pointer place-items-center rounded-md">
                <span className={`grid size-5.5 place-items-center rounded-[6px] border-[1.5px] ${done ? "border-brand bg-brand text-button-foreground" : "border-input text-transparent group-hover:text-muted-foreground"}`}><Icon name="check" className="size-4" /></span>
              </button>
              {done ? (
                <>
                  <span className="min-w-0 flex-1 py-3 break-words text-muted-foreground line-through">{task.title}</span>
                  <button type="button" disabled={busy} onClick={() => set(task, false)} className="min-h-11 cursor-pointer px-2 text-sm font-medium text-primary underline">Undo</button>
                </>
              ) : (
                <Link href={`/w/${workspaceId}/tasks#task-${task.id}`} className="flex min-w-0 flex-1 items-center gap-3 py-3 hover:text-primary">
                  <span className="min-w-0 break-words">{task.title}</span>
                  {task.dueDate && <span className={`shrink-0 text-sm font-medium ${late ? "text-destructive" : task.dueDate === today ? "text-primary" : "text-muted-foreground"}`}>{late ? "Overdue" : task.dueDate === today ? "Due today" : `Due ${formatDate(new Date(task.dueDate))}`}</span>}
                  <Icon name="next" className="ml-auto size-4 text-muted-foreground" />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      {error && <div className="mt-3"><Notice>{error}</Notice></div>}
    </>
  );
}
