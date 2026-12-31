import { describe, expect, it } from "vitest";
import { suggestQuestions } from "@/lib/dashboard";

const empty = { planned: false, monthlyProfitCents: null, openTasks: 0, highRisks: 0 };

describe("suggestQuestions", () => {
  it("asks about a loss only when there is one", () => {
    expect(suggestQuestions({ ...empty, planned: true, monthlyProfitCents: -3500 })[0]).toBe("Why am I losing money?");
    expect(suggestQuestions({ ...empty, planned: true, monthlyProfitCents: 0 })).not.toContain("Why am I losing money?");
  });
  it("does not mention a plan, tasks or risks that do not exist", () => {
    const questions = suggestQuestions(empty);
    expect(questions).toHaveLength(3);
    expect(questions.join(" ")).not.toMatch(/my plan|prioritize|risk|expenses/);
  });
  it("offers three different questions in every state", () => {
    for (const planned of [true, false]) for (const profit of [null, -1, 1]) for (const n of [0, 2]) {
      const questions = suggestQuestions({ planned, monthlyProfitCents: profit, openTasks: n, highRisks: n });
      expect(new Set(questions).size).toBe(3);
    }
  });
});
