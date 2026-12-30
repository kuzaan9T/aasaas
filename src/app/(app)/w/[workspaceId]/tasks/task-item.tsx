"use client";

import { type FormEvent, useState } from "react";
import { ConfirmDeleteItem } from "@/components/confirm-delete-item";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";
import { PRIORITIES, TASK_STATUSES, type TaskInput } from "@/lib/task-schema";

export type TaskView = TaskInput & { id: string; origin: string };
type Props = { workspaceId: string; tasks: TaskView[] };

export function NewTask({ workspaceId, tasks }: Props) {
  const [open, setOpen] = useState(false);
  if (!open) return <Button onClick={() => setOpen(true)}>Add a task</Button>;
  return <TaskForm workspaceId={workspaceId} tasks={tasks} onClose={() => setOpen(false)} />;
}

export function TaskItem({ workspaceId, tasks, task }: Props & { task: TaskView }) {
  const [editing, setEditing] = useState(false);
  const { busy, error, run } = useAction();
  const url = `/api/v1/workspaces/${workspaceId}/tasks/${task.id}`;
  const waitingFor = tasks.filter((t) => task.dependsOn.includes(t.id) && t.status !== "completed");
  if (editing) {
    return <li className="p-4"><TaskForm workspaceId={workspaceId} tasks={tasks} task={task} onClose={() => setEditing(false)} /></li>;
  }
  return (
    <li className="space-y-2 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <p className={`font-medium break-words ${task.status === "completed" ? "text-muted-foreground line-through" : ""}`}>{task.title}</p>
          <p className="text-sm text-muted-foreground">
            {task.priority} priority{task.dueDate && `, due ${task.dueDate}`}
          </p>
        </div>
        <Select
          className="w-36"
          aria-label={`Status of ${task.title}`}
          value={task.status}
          disabled={busy}
          onChange={(event) => run("PUT", url, { ...task, status: event.target.value })}
        >
          {Object.entries(TASK_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
      </div>
      {waitingFor.length > 0 && <p className="text-sm">Waits for: {waitingFor.map((t) => t.title).join(", ")}</p>}
      {error && <Notice>{error}</Notice>}
      <details className="text-sm">
        <summary className="cursor-pointer text-primary">Details</summary>
        <div className="mt-2 space-y-3">
          {task.description && <p className="break-words whitespace-pre-line">{task.description}</p>}
          <p className="text-muted-foreground">{task.origin}</p>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setEditing(true)}>Edit</Button>
            <ConfirmDeleteItem url={url} title="Delete this task?" description="Tasks that wait for it will no longer wait." />
          </div>
        </div>
      </details>
    </li>
  );
}

function TaskForm({ workspaceId, tasks, task, onClose }: Props & { task?: TaskView; onClose: () => void }) {
  const { busy, error, run } = useAction();
  const id = task?.id ?? "new";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = { ...Object.fromEntries(form), dependsOn: form.getAll("dependsOn") };
    const url = `/api/v1/workspaces/${workspaceId}/tasks`;
    if (await run(task ? "PUT" : "POST", task ? `${url}/${task.id}` : url, body)) onClose();
  }
  const others = tasks.filter((t) => t.id !== task?.id);
  return (
    <form onSubmit={submit} className="space-y-4">
      <Field id={`title-${id}`} label="Task"><Input name="title" required minLength={3} maxLength={200} defaultValue={task?.title} /></Field>
      <Field id={`description-${id}`} label="Description"><Textarea name="description" rows={3} maxLength={2000} defaultValue={task?.description} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`priority-${id}`} label="Priority">
          <Select name="priority" defaultValue={task?.priority ?? "medium"}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</Select>
        </Field>
        <Field id={`status-${id}`} label="Status">
          <Select name="status" defaultValue={task?.status ?? "todo"}>
            {Object.entries(TASK_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </Field>
        <Field id={`milestone-${id}`} label="Milestone"><Input name="milestone" maxLength={100} defaultValue={task?.milestone} /></Field>
        <Field id={`due-${id}`} label="Due date"><Input type="date" name="dueDate" defaultValue={task?.dueDate} /></Field>
      </div>
      {others.length > 0 && (
        <fieldset>
          <legend className="text-sm font-medium">Must wait for</legend>
          <div className="mt-2 max-h-48 space-y-2 overflow-y-auto rounded-md border p-3">
            {others.map((t) => (
              <label key={t.id} className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="dependsOn" value={t.id} defaultChecked={task?.dependsOn.includes(t.id)} className="mt-0.5 size-4 accent-primary" />
                {t.title}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {error && <Notice>{error}</Notice>}
      <div className="flex gap-3">
        <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save task"}</Button>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}
