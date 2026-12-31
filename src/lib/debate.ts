import { AGENTS, type AgentId, type Conclusion, type Critique, type Position, type Review } from "@/agents/agents";

// Turns the saved steps of a Boardroom session into a debate that a page can show.
// It only reads what the worker saved, so the page never shows activity that did not happen.

type StepStatus = "queued" | "running" | "completed" | "failed" | "cancelled";
export type DebateStep = { key: string; status: StepStatus; output?: unknown; error?: string | null; startedAt?: Date | null };

/** One contribution. `said` is null until it is finished. */
export type Turn<T> = { status: StepStatus; said: T | null; error: string | null; startedAt: Date | null };
export type Adviser = { id: AgentId; name: string; opening: Turn<Position>; reply: Turn<Review> };
export type Stage = { name: string; status: StepStatus };

const WAITING = { status: "queued", said: null, error: null, startedAt: null } as const;

function turn<T>(step: DebateStep | undefined): Turn<T> {
  if (!step) return WAITING;
  const said = step.status === "completed" ? (step.output as T) : null;
  return { status: step.status, said, error: step.error ?? null, startedAt: step.startedAt ?? null };
}

/** A group of steps is finished when all of them are, and working as soon as one of them has started. */
function together(turns: { status: StepStatus }[]): StepStatus {
  const has = (status: StepStatus) => turns.some((t) => t.status === status);
  if (turns.length > 0 && turns.every((t) => t.status === "completed")) return "completed";
  if (has("failed")) return "failed";
  if (has("cancelled")) return "cancelled";
  return has("running") || has("completed") ? "running" : "queued";
}

export function buildDebate(steps: DebateStep[]) {
  const find = (key: string) => steps.find((s) => s.key === key);
  const chair = turn<{ advisers: AgentId[]; reason: string }>(find("chair"));
  const research = find("research:market_researcher");
  const advisers: Adviser[] = steps
    .filter((s) => s.key.startsWith("position:"))
    .map((s) => {
      const id = s.key.split(":")[1] as AgentId;
      return { id, name: AGENTS[id].name, opening: turn<Position>(s), reply: turn<Review>(find(`review:${id}`)) };
    });
  const critique = turn<Critique>(find("critique:critic"));
  const conclusion = turn<Conclusion>(find("conclusion"));
  const searches = research && turn<{ searches: { query: string; found: number }[] }>(research);

  const stages: Stage[] = [
    { name: "Selecting advisers", status: chair.status },
    ...(searches ? [{ name: "Web search", status: searches.status }] : []),
    { name: "Opening positions", status: together(advisers.map((a) => a.opening)) },
    { name: "Responses and review", status: together(advisers.length > 0 ? [...advisers.map((a) => a.reply), critique] : []) },
    { name: "Recommendation", status: conclusion.status },
  ];
  return { chair, searches, advisers, critique, conclusion, stages };
}
export type Debate = ReturnType<typeof buildDebate>;

/** The adviser an answer is addressed to. The name was written by the AI, so it can be unknown. */
export function findAdviser(advisers: Adviser[], name: string) {
  const plain = (text: string) => text.toLowerCase().replace(/[^a-z]/g, "");
  return advisers.find((a) => plain(a.name) === plain(name) || plain(a.id) === plain(name));
}

/** The result of the replies in one or two sentences, or null while somebody still has to answer. */
export function describeReplies(advisers: Adviser[]): string | null {
  const replies = advisers.map((a) => ({ name: a.name, said: a.reply.said }));
  if (replies.length === 0 || replies.some((r) => !r.said)) return null;
  const changed = replies.filter((r) => r.said?.changedMind).map((r) => r.name);
  const against = replies.flatMap((r) => r.said?.responses ?? []).filter((r) => r.stance === "disagree").length;
  const minds =
    changed.length === 0
      ? "No adviser changed position."
      : changed.length === replies.length
        ? "Every adviser changed position."
        : `The ${changed.join(" and the ")} changed position.`;
  return `${minds} ${against === 0 ? "No response disagrees outright." : against === 1 ? "One response disagrees." : `${against} responses disagree.`}`;
}

export const secondsSince = (date: Date, now = Date.now()) => Math.max(0, Math.round((now - date.getTime()) / 1000));
