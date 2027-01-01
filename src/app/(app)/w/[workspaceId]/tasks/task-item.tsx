"use client";

import { type FormEvent, useState } from "react";
import { AskMore } from "@/components/ask-more";
import { ConfirmDeleteItem } from "@/components/confirm-delete-item";
import { Disclosure } from "@/components/disclosure";
import { Field } from "@/components/field";
import { Level } from "@/components/level";
import { Notice } from "@/components/notice";
import { Select } from "@/components/select";
import { StatusSelect } from "@/components/status-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/components/use-action";
import { useUnsaved } from "@/components/use-unsaved";
import { formatDate } from "@/lib/format-date";
import { PRIORITIES, TASK_STATUSES, type TaskInput } from "@/lib/task-schema";

export type TaskView = TaskInput & { id: string; origin: string };
type Props = { workspaceId: string; tasks: TaskView[] };

export function NewTask({ workspaceId, tasks, startOpen = false }: Props & { startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  if (!open) return <Button onClick={() => setOpen(true)}>Add a task</Button>;
  return <TaskForm workspaceId={workspaceId} tasks={tasks} onClose={() => setOpen(false)} />;
}

export function TaskItem({ workspaceId, tasks, task }: Props & { task: TaskView }) {
  const [editing, setEditing] = useState(false);
  const { busy, error, run } = useAction();
  const url = `/api/v1/workspaces/${workspaceId}/tasks/${task.id}`;
  const waitingFor = tasks.filter((t) => task.dependsOn.includes(t.id) && t.status !== "completed");
  if (editing) {
    return <li className="py-6"><TaskForm workspaceId={workspaceId} tasks={tasks} task={task} onClose={() => setEditing(false)} /></li>;
  }
  const completed = task.status === "completed";
  const setStatus = (status: string) => run("PUT", url, { ...task, status });
  return (
    <li className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-2 py-5 sm:grid-cols-[2.75rem_minmax(0,1fr)_10rem] sm:gap-x-4">
      <button
        type="button"
        disabled={busy}
        aria-label={completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
        onClick={() => setStatus(completed ? "todo" : "completed")}
        className="group grid size-11 cursor-pointer place-items-center rounded-full"
      >
        <span className={`grid size-7 place-items-center rounded-full border-2 ${completed ? "border-primary bg-primary text-primary-foreground" : "border-input text-transparent group-hover:border-primary group-hover:text-primary"}`}>
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg>
        </span>
      </button>
      <div className="min-w-0 pt-1.5">
        <p className={`text-lg leading-snug font-semibold break-words ${completed ? "text-muted-foreground line-through" : ""}`}>{task.title}</p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {!completed && <Level level={task.priority} noun="priority" />}
          {task.dueDate && <span>Due {formatDate(new Date(task.dueDate))}</span>}
        </p>
        {waitingFor.length > 0 && !completed && <p className="mt-2 border-l-4 border-brand pl-3 text-sm break-words">Depends on: {waitingFor.map((t) => t.title).join(", ")}</p>}
      </div>
      <div className="col-start-2 mt-3 sm:col-start-3 sm:row-start-1 sm:mt-0">
        <StatusSelect className="w-40" tone={TONES[task.status]} aria-label={`Status of ${task.title}`} value={task.status} disabled={busy} onChange={(event) => setStatus(event.target.value)}>
          {Object.entries(TASK_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </StatusSelect>
      </div>
      <div className="col-start-2 sm:col-end-4">
        {error && <div className="mt-3"><Notice>{error}</Notice></div>}
        <Disclosure summary="Details" className="mt-1 text-sm">
          <div className="space-y-3 pb-2 text-base">
            {task.description && <p className="leading-relaxed break-words whitespace-pre-line">{task.description}</p>}
            <p className="text-sm text-muted-foreground">{task.origin}</p>
            <AskMore workspaceId={workspaceId} about={task.title} topic={{ kind: "task", id: task.id, part: "" }} />
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setEditing(true)}>Edit</Button>
              <ConfirmDeleteItem url={url} title="Delete this task?" description="Tasks that depend on it will no longer be blocked by it. This action cannot be undone." />
            </div>
          </div>
        </Disclosure>
      </div>
    </li>
  );
}

const TONES = { todo: "waiting", in_progress: "active", blocked: "stuck", completed: "done" } as const;

function TaskForm({ workspaceId, tasks, task, onClose }: Props & { task?: TaskView; onClose: () => void }) {
  const { busy, error, run } = useAction();
  const [changed, setChanged] = useState(false);
  useUnsaved(changed && !busy);
  const id = task?.id ?? "new";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = { ...Object.fromEntries(form), dependsOn: form.getAll("dependsOn") };
    const url = `/api/v1/workspaces/${workspaceId}/tasks`;
    if (await run(task ? "PUT" : "POST", task ? `${url}/${task.id}` : url, body, undefined, task ? "The task has been saved." : "The task has been added.")) onClose();
  }
  const others = tasks.filter((t) => t.id !== task?.id);
  return (
    <form onSubmit={submit} onInput={() => setChanged(true)} className="space-y-4">
      <Field id={`title-${id}`} label="Task"><Input name="title" required minLength={3} maxLength={200} defaultValue={task?.title} /></Field>
      <Field id={`description-${id}`} label="Description"><Textarea name="description" rows={3} maxLength={2000} defaultValue={task?.description} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`priority-${id}`} label="Priority">
          <Select name="priority" defaultValue={task?.priority ?? "medium"}>{PRIORITIES.map((p) => <option key={p} value={p}>{p[0]!.toUpperCase() + p.slice(1)}</option>)}</Select>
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
          <legend className="text-sm font-medium">Depends on</legend>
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
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save task"}</Button>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}
