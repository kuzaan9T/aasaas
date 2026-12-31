import { describe, expect, it } from "vitest";
import { type DebateStep, buildDebate, describeReplies, findAdviser } from "@/lib/debate";

const position = (recommendation: string) => ({ recommendation, reasoning: "Because.", evidence: [], risks: [], missingInformation: [] });
const review = (stance: string, changedMind: boolean) => ({ responses: [{ to: "Financial Analyst", stance, comment: "Why." }], changedMind, finalRecommendation: "Now this." });
const step = (key: string, status: DebateStep["status"] = "queued", output: unknown = null): DebateStep => ({ key, status, output });
const states = (steps: DebateStep[]) => buildDebate(steps).stages.map((s) => s.status);

const opened = [
  step("chair", "completed", { advisers: [], reason: "Money matters here." }),
  step("position:operations_planner", "completed", position("Rent first.")),
  step("position:financial_analyst", "completed", position("Buy one.")),
];

describe("buildDebate", () => {
  it("shows a session that has just started, before any adviser was chosen", () => {
    const debate = buildDebate([step("chair", "running")]);
    expect(debate.advisers).toEqual([]);
    expect(debate.stages.map((s) => s.status)).toEqual(["running", "queued", "queued", "queued"]);
  });
  it("adds a web search only when the founder asked for one", () => {
    expect(buildDebate(opened).stages.map((s) => s.name)).not.toContain("Web search");
    expect(buildDebate([...opened, step("research:market_researcher", "running")]).stages.map((s) => s.name)).toContain("Web search");
  });
  it("puts each reply with its adviser and shows only finished words", () => {
    const { advisers } = buildDebate([...opened, step("review:financial_analyst", "running", { half: "written" }), step("review:operations_planner", "completed", review("disagree", true))]);
    expect(advisers.map((a) => [a.name, a.reply.status, a.reply.said?.finalRecommendation ?? null])).toEqual([
      ["Operations Planner", "completed", "Now this."],
      ["Financial Analyst", "running", null],
    ]);
  });
  it("counts a round as finished only when everybody is, the Critic too", () => {
    const replies = [step("review:operations_planner", "completed", review("agree", false)), step("review:financial_analyst", "completed", review("agree", false))];
    expect(states([...opened, ...replies, step("critique:critic", "running")])).toEqual(["completed", "completed", "running", "queued"]);
    expect(states([...opened, ...replies, step("critique:critic", "completed", {}), step("conclusion", "running")])).toEqual(["completed", "completed", "completed", "running"]);
  });
  it("shows a failed adviser as a stopped round and keeps the reason", () => {
    const debate = buildDebate([...opened.slice(0, 2), { ...step("position:financial_analyst", "failed"), error: "The AI service is temporarily unavailable." }]);
    expect(debate.stages[1]?.status).toBe("failed");
    expect(debate.advisers[1]?.opening.error).toBe("The AI service is temporarily unavailable.");
  });
});

describe("describeReplies", () => {
  const after = (first: unknown, second: unknown) =>
    describeReplies(buildDebate([...opened, step("review:operations_planner", "completed", first), step("review:financial_analyst", second ? "completed" : "running", second)]).advisers);
  it("waits until everybody has answered", () => expect(after(review("agree", true), null)).toBeNull());
  it("names who changed position and counts the disagreements", () => {
    expect(after(review("disagree", false), review("partly", true))).toBe("The Financial Analyst changed position. One response disagrees.");
    expect(after(review("disagree", false), review("disagree", false))).toBe("No adviser changed position. 2 responses disagree.");
    expect(after(review("agree", true), review("partly", true))).toBe("Every adviser changed position. No response disagrees outright.");
  });
});

describe("findAdviser", () => {
  const { advisers } = buildDebate(opened);
  it.each(["Financial Analyst", "financial analyst", "financial_analyst"])("recognises %s", (name) => expect(findAdviser(advisers, name)?.id).toBe("financial_analyst"));
  it("does not guess when the name is unknown", () => expect(findAdviser(advisers, "The accountant")).toBeUndefined());
});
