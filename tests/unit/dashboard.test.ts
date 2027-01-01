import { describe, expect, it } from "vitest";
import { nextStep, priorities, suggestQuestions } from "@/lib/dashboard";

const empty = { planned: false, monthlyProfitCents: null, openTasks: 0, highRisks: 0 };

describe("suggestQuestions", () => {
  it("asks about a loss only when there is one", () => {
    expect(suggestQuestions({ ...empty, planned: true, monthlyProfitCents: -3500 })[0]).toBe("Why am I losing money?");
    expect(suggestQuestions({ ...empty, planned: true, monthlyProfitCents: 0 })).not.toContain("Why am I losing money?");
  });
  it("does not mention a plan, tasks or risks that do not exist", () => {
    const questions = suggestQuestions(empty);
    expect(questions).toHaveLength(2);
    expect(questions.join(" ")).not.toMatch(/my plan|prioritize|risk|expenses/);
  });
  it("offers two different questions in every state", () => {
    for (const planned of [true, false]) for (const profit of [null, -1, 1]) for (const n of [0, 2]) {
      const questions = suggestQuestions({ planned, monthlyProfitCents: profit, openTasks: n, highRisks: n });
      expect(new Set(questions).size).toBe(2);
    }
  });
});

describe("nextStep", () => {
  const base = "/w/1";
  const nothing = { base, planReady: false, documentReady: false, questions: false, planned: true, hasOpenTasks: false };
  it("puts what waits for the founder before what is running", () => {
    expect(nextStep({ ...nothing, planned: false }).go).toBe("Start planning");
    expect(nextStep({ ...nothing, working: "/w/1/plan" }).go).toBe("View progress");
    expect(nextStep({ ...nothing, working: "/w/1/plan", decision: "/w/1/boardroom/2" })).toMatchObject({ go: "Review decision", href: "/w/1/boardroom/2" });
    expect(nextStep({ ...nothing, decision: "/w/1/boardroom/2", planReady: true }).go).toBe("Review my plan");
    expect(nextStep({ ...nothing, questions: true }).go).toBe("Continue setup");
    expect(nextStep({ ...nothing, hasOpenTasks: true }).go).toBe("View next task");
  });
  it("offers no button when nothing is waiting", () => {
    expect(nextStep(nothing).href).toBeUndefined();
  });
});

describe("priorities", () => {
  const task = (id: string, more = {}) => ({ id, status: "todo" as const, dueDate: "", priority: "medium" as const, dependsOn: [] as string[], ...more });
  it("starts with the earliest date, then the most important task", () => {
    const tasks = [task("low", { priority: "low" }), task("high", { priority: "high" }), task("later", { dueDate: "2027-03-01" }), task("late", { dueDate: "2026-12-01" })];
    expect(priorities(tasks).map((t) => t.id)).toEqual(["late", "later", "high", "low"]);
  });
  it("leaves out completed tasks and tasks that wait for another one", () => {
    const tasks = [task("done", { status: "completed" as never }), task("open"), task("after-open", { dependsOn: ["open"] }), task("after-done", { dependsOn: ["done"] })];
    expect(priorities(tasks).map((t) => t.id)).toEqual(["open", "after-done"]);
  });
});
