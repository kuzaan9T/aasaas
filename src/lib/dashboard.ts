import type { TaskView } from "./task-schema";

type State = {
  base: string;
  /** The page of the newest AI job, when that job failed. */
  failed?: string;
  planReady: boolean;
  /** A debate that waits for a decision, also one that was postponed. */
  decision?: string;
  documentReady: boolean;
  questions: boolean;
  /** The page of a job the agents are working on. */
  working?: string;
  planned: boolean;
  hasOpenTasks: boolean;
};

/**
 * The one thing to do next. What waits for the founder comes first, then what is running, then new work.
 * It only leads to a page: nothing here starts paid AI work.
 */
export function nextStep({ base, ...now }: State): { text: string; go?: string; href?: string } {
  if (now.failed) return { text: "The AI team could not finish its last job.", go: "Review problem", href: now.failed };
  if (now.planReady) return { text: now.planned ? "An update of your plan is ready to review." : "Your business plan is ready to review.", go: "Review my plan", href: `${base}/plan` };
  if (now.decision) return { text: "A Boardroom decision is waiting for you.", go: "Review decision", href: now.decision };
  if (now.questions) return { text: "Your AI team needs a few answers before it can plan.", go: "Continue setup", href: `${base}/plan` };
  if (now.documentReady) return { text: "The details of your document are ready to review.", go: "Review document", href: `${base}/updates` };
  if (now.working) return { text: "Your AI team is working. You can leave this page.", go: "View progress", href: now.working };
  if (!now.planned) return { text: "Your AI team is ready to research and plan your business.", go: "Start planning", href: `${base}/plan` };
  if (now.hasOpenTasks) return { text: "Your plan is approved. Continue with your tasks.", go: "View next task", href: `${base}/tasks` };
  return { text: "Nothing is waiting for you today." };
}

type Task = Pick<TaskView, "id" | "status" | "dueDate" | "priority" | "dependsOn">;
const WEIGHT = { high: 0, medium: 1, low: 2 };

/** The tasks that can be done now: overdue first, then the next dates, then the most important ones. */
export function priorities<T extends Task>(tasks: T[]): T[] {
  const done = new Set(tasks.filter((t) => t.status === "completed").map((t) => t.id));
  return tasks
    .filter((t) => t.status !== "completed" && t.dependsOn.every((id) => done.has(id)))
    .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999") || WEIGHT[a.priority] - WEIGHT[b.priority]);
}

/** Two questions that fit the state of the business. They are only text: nothing is asked before the founder clicks. */
export function suggestQuestions(state: { planned: boolean; monthlyProfitCents: number | null; openTasks: number; highRisks: number }): string[] {
  const loss = state.monthlyProfitCents !== null && state.monthlyProfitCents < 0;
  return [
    ...(loss ? ["Why am I losing money?"] : []),
    ...(state.openTasks > 0 ? ["What should I prioritize today?"] : []),
    ...(state.highRisks > 0 ? ["Which risk should I reduce first?"] : []),
    ...(state.monthlyProfitCents !== null ? ["How can I reduce my expenses?"] : []),
    ...(state.planned ? ["What is the weakest part of my plan?"] : ["What should I find out before I start?", "Which information is still missing?"]),
    "How do I find my first customers?",
  ].slice(0, 2);
}
