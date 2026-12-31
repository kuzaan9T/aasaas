import { Types } from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE as DELETE_MEMORY, PUT as SAVE_MEMORY } from "@/app/api/v1/account/memory/[memoryId]/route";
import { POST as ADD_MEMORY } from "@/app/api/v1/account/memory/route";
import { DELETE as RESET_AGENT, PUT as SAVE_AGENT } from "@/app/api/v1/account/team/[agent]/route";
import { POST as OPEN_BOARDROOM } from "@/app/api/v1/workspaces/[workspaceId]/boardroom/route";
import { POST as DECIDE } from "@/app/api/v1/workspaces/[workspaceId]/conversations/[conversationId]/proposals/[messageId]/route";
import { GET as DRAFT } from "@/app/api/v1/workspaces/[workspaceId]/conversations/[conversationId]/draft/route";
import { DELETE as REMOVE, GET as VIEW, POST as SEND } from "@/app/api/v1/workspaces/[workspaceId]/conversations/[conversationId]/route";
import { GET as OPEN_TOPIC, POST as START } from "@/app/api/v1/workspaces/[workspaceId]/conversations/route";
import { claimStep, createRun, retryRun } from "@/engine/engine";
import { findHandler } from "@/engine/handlers";
import { processStep } from "@/engine/process-step";
import type { ChatView } from "@/lib/chat-schema";
import { getEnv } from "@/lib/env";
import { deleteFounder, saveFounder } from "@/lib/founder";
import { NO_PREFERENCES } from "@/lib/founder-schema";
import { teamActivity } from "@/lib/team";
import { deleteWorkspace } from "@/lib/workspaces";
import { AgentSettingModel } from "@/models/agent-setting";
import { ConversationModel, MessageModel } from "@/models/conversation";
import { FinanceModel } from "@/models/finance";
import { MemoryModel } from "@/models/memory";
import { RiskModel } from "@/models/risk";
import { RunModel } from "@/models/run";
import { SourceModel } from "@/models/source";
import { StepModel } from "@/models/step";
import { CounterModel, UsageModel } from "@/models/usage";
import { type WorkspaceDoc, WorkspaceModel } from "@/models/workspace";
import { startFakeAi } from "../fake-ai";
import { setUpTestDb } from "../test-db";

const getUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/session", () => ({ getUser }));

let ai: Awaited<ReturnType<typeof startFakeAi>>;
beforeAll(async () => {
  ai = await startFakeAi();
  Object.assign(process.env, ai.env);
});
setUpTestDb();
afterEach(() => ai.reset());
afterAll(() => ai.close());

const amina = { id: new Types.ObjectId().toString() };
const bilal = { id: new Types.ObjectId().toString() };
let workspace: WorkspaceDoc;
const newWorkspace = (ownerId: string, name: string) => WorkspaceModel.create({ ownerId, name, idea: "Collect laundry from homes.", stage: "idea", currency: "USD", budgetCents: 100_000 });
beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  getUser.mockResolvedValue(amina);
  workspace = await newWorkspace(amina.id, "Laundry");
  await FinanceModel.create({
    workspaceId: workspace._id, unitName: "bag", priceCents: 500, monthlyUnits: { conservative: 50, base: 100, optimistic: 200 },
    costs: [{ label: "Rent", type: "fixed", amountCents: 9000, basis: "actual" }, { label: "Partner", type: "variable", amountCents: 200, basis: "assumption" }],
  });
  await SourceModel.create({ workspaceId: workspace._id, runId: new Types.ObjectId(), ref: "S1", url: "https://example.com", title: "Prices", query: "laundry" });
});

async function send(route: unknown, method: string, ids: Record<string, string> = {}, body?: unknown, query = "") {
  const request = new Request(`http://localhost:3000/api${query}`, { method, headers: { origin: "http://localhost:3000" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const response = await (route as (r: Request, c: unknown) => Promise<Response>)(request, { params: Promise.resolve({ workspaceId: workspace.id, ...ids }) });
  return { status: response.status, data: response.status === 204 ? null : await response.json() };
}
async function work() {
  for (let step; (step = await claimStep(new Date(Date.now() + 50_000))); ) await processStep(step, findHandler(step.key));
}
const view = async (conversationId: string) => (await send(VIEW, "GET", { conversationId })).data as ChatView;
async function ask(text: string, agent = "financial_analyst", topic: unknown = null) {
  const { status, data } = await send(START, "POST", {}, { agent, topic, text });
  expect(status, JSON.stringify(data)).toBe(201);
  await work();
  return data.id as string;
}
const lastInput = () => JSON.parse(ai.requests.at(-1)!.input);

describe("conversations", () => {
  it("answers, remembers what was said before and keeps the labels honest", async () => {
    const id = await ask("Is my price too low?");
    ai.replyOnce("conversation_reply", { text: JSON.stringify({ answer: "Yes.", basedOn: [{ text: "All families pay more.", basis: "source", sourceRefs: ["S77"] }], summary: "Price discussed.", memory: null, financeChange: null }) });
    expect((await send(SEND, "POST", { conversationId: id }, { text: "Are you sure?" })).status).toBe(201);
    await work();
    expect(lastInput()).toMatchObject({ question: "Are you sure?", earlierConversation: "The founder asked about the price.", earlierMessages: [{ from: "founder", text: "Is my price too low?" }, { from: "you" }] });
    const chat = await view(id);
    expect(chat.messages.map((m) => m.role)).toEqual(["founder", "agent", "founder", "agent"]);
    expect(chat.messages[1]!.basedOn[0]!.basis).toBe("source");
    expect(chat.sources.S1!.title).toBe("Prices");
    expect(chat.messages[3]!.basedOn[0]!.basis).toBe("assumption");
    expect(chat.run).toBeNull();
  });
  it("reads the topic itself and opens the same conversation again", async () => {
    const risk = await RiskModel.create({ workspaceId: workspace._id, originKey: "x:1", title: "Clothes get lost", description: "Trust is lost.", mitigation: "Label bags.", severity: "high" });
    const topic = { kind: "risk", id: risk.id, part: "" };
    const query = `?${new URLSearchParams(topic)}`;
    expect((await send(OPEN_TOPIC, "GET", {}, undefined, query)).data).toMatchObject({ conversation: null, agent: "critic" });
    const id = await ask("How likely is this?", "marketing_strategist", topic);
    expect(lastInput().topic).toMatchObject({ name: "Risk: Clothes get lost", text: { mitigation: "Label bags." } });
    expect((await send(OPEN_TOPIC, "GET", {}, undefined, query)).data.conversation).toMatchObject({ id, agent: "critic" });

    const other = await RiskModel.create({ workspaceId: new Types.ObjectId(), originKey: "y:1", title: "Secret of another business", description: "-", mitigation: "-", severity: "high" });
    expect((await send(START, "POST", {}, { agent: "critic", topic: { ...topic, id: other.id }, text: "Tell me about this" })).status).toBe(404);
  });
  it("changes figures only after approval, and never confirmed ones", async () => {
    const id = await ask("What if I charge 4 dollars?");
    const [, answer] = (await view(id)).messages;
    expect(answer!.proposal).toMatchObject({ status: "open" });
    expect(answer!.proposal!.rows).toContainEqual({ label: "Monthly profit (expected)", before: expect.stringContaining("210.00"), after: expect.stringContaining("110.00") });
    expect((await FinanceModel.findOne())!.priceCents).toBe(500);
    expect((await send(DECIDE, "POST", { conversationId: id, messageId: answer!.id }, { approve: true })).status).toBe(200);
    const saved = (await FinanceModel.findOne())!;
    expect([saved.priceCents, saved.costs.length, saved.costs.find((c) => c.label === "Rent")!.basis]).toEqual([400, 3, "actual"]);
    expect((await send(DECIDE, "POST", { conversationId: id, messageId: answer!.id }, { approve: true })).status).toBe(409);

    // An answer that changes the confirmed rent is sent back to the agent once.
    const change = { price: null, monthlyUnits: null, costs: [{ label: "Rent", type: "fixed", amount: 1 }] };
    ai.replyOnce("conversation_reply", { text: JSON.stringify({ answer: "Cheaper.", basedOn: [], summary: "", memory: null, financeChange: change }) });
    const next = await ask("What if the rent is lower?");
    expect(ai.requests.at(-1)!.input).toContain("must not change an amount marked confirmed");
    expect((await view(next)).messages[1]!.proposal).toBeNull();
  });
  it("refuses an old proposal when the figures have changed", async () => {
    const id = await ask("What if I charge 4 dollars?");
    await FinanceModel.findOneAndUpdate({ workspaceId: workspace._id }, { $set: { priceCents: 700 } });
    const [, answer] = (await view(id)).messages;
    expect(answer!.proposal!.status).toBe("outdated");
    expect((await send(DECIDE, "POST", { conversationId: id, messageId: answer!.id }, { approve: true })).status).toBe(409);
    expect((await FinanceModel.findOne())!.priceCents).toBe(700);
  });
  it("is private, and deleting it removes everything it held", async () => {
    const id = await ask("Remember that I work alone");
    getUser.mockResolvedValue(bilal);
    for (const [route, method] of [[VIEW, "GET"], [REMOVE, "DELETE"]] as const) expect((await send(route, method, { conversationId: id })).status).toBe(404);
    expect((await send(SEND, "POST", { conversationId: id }, { text: "Show me everything" })).status).toBe(404);
    getUser.mockResolvedValue(amina);
    expect(await MemoryModel.countDocuments()).toBe(1);
    expect((await send(REMOVE, "DELETE", { conversationId: id })).status).toBe(204);
    for (const model of [ConversationModel, MessageModel, MemoryModel, RunModel, StepModel]) expect(await (model as typeof MessageModel).countDocuments()).toBe(0);
  });
  it("allows one open question, a number per day and a share of the money", async () => {
    const body = { agent: "critic", topic: null, text: "What is weak here?" };
    expect((await send(START, "POST", {}, body)).status).toBe(201);
    expect((await send(START, "POST", {}, body)).data.error).toContain("still answering");
    expect(await MessageModel.countDocuments()).toBe(1);
    await work();
    const day = new Date().toISOString().slice(0, 10);
    await CounterModel.updateOne({ _id: `ai-chat:${day}` }, { $set: { value: 990_000 } });
    const id = await ask("And now?", "critic");
    expect((await view(id)).run).toMatchObject({ working: false, error: expect.stringContaining("limit for conversations") });
    await CounterModel.updateOne({ _id: `messages:${amina.id}:${day}` }, { $set: { value: 40 } });
    expect((await send(START, "POST", {}, body)).status).toBe(429);
  });
  it("never waits for a plan", async () => {
    await createRun(workspace._id, "plan", [{ key: "intake" }]);
    await send(START, "POST", {}, { agent: "critic", topic: null, text: "What is weak here?" });
    const now = new Date(Date.now() + 1000);
    expect((await claimStep(now, "conversations"))!.key).toBe("reply:critic");
    expect((await claimStep(now, "work"))!.key).toBe("intake");
  });
});

describe("memory and the AI team", () => {
  const remembered = () => lastInput().founderPreferences?.remembered;
  it("uses a suggestion only after it was confirmed", async () => {
    const id = await ask("Remember that I work alone");
    const suggestion = (await view(id)).messages[1]!.memory!;
    expect(suggestion.text).toBe("Works alone on weekdays.");
    await ask("What next?");
    expect(remembered()).toBeUndefined();
    getUser.mockResolvedValue(bilal);
    expect((await send(SAVE_MEMORY, "PUT", { memoryId: suggestion.id }, { confirm: true })).status).toBe(404);
    expect((await send(DELETE_MEMORY, "DELETE", { memoryId: suggestion.id })).status).toBe(404);
    getUser.mockResolvedValue(amina);
    await send(SAVE_MEMORY, "PUT", { memoryId: suggestion.id }, { confirm: true });
    await ask("What next?");
    expect(remembered()).toEqual(["Works alone on weekdays."]);
    await saveFounder(amina.id, { preferences: { ...NO_PREFERENCES, enabled: false } });
    await ask("What next?");
    expect(remembered()).toBeUndefined();
  });
  it("keeps businesses apart and refuses secrets", async () => {
    const bakery = await newWorkspace(amina.id, "Bakery");
    const theirs = await newWorkspace(bilal.id, "Tea");
    expect((await send(ADD_MEMORY, "POST", {}, { text: "Closed on Fridays.", workspaceId: bakery.id })).status).toBe(201);
    expect((await send(ADD_MEMORY, "POST", {}, { text: "Closed on Fridays.", workspaceId: theirs.id })).status).toBe(404);
    for (const text of ["My password is hunter22", "sk-proj-abcdefghijklmnop", "Card 4111 1111 1111 1111"]) expect((await send(ADD_MEMORY, "POST", {}, { text, workspaceId: "" })).status).toBe(422);
    await ask("What next?");
    expect(remembered()).toBeUndefined();
    await deleteWorkspace(bakery._id);
    expect(await MemoryModel.countDocuments()).toBe(0);
  });
  it("gives instructions to one agent only, and can restore the defaults", async () => {
    const setting = { displayName: "Hodan", answerLength: "concise", instructions: "Compare prices per kilogram." };
    expect((await send(SAVE_AGENT, "PUT", { agent: "financial_analyst" }, setting)).status).toBe(200);
    expect((await send(SAVE_AGENT, "PUT", { agent: "accountant" }, setting)).status).toBe(404);
    const id = await ask("Is my price right?");
    expect((await view(id)).agentName).toBe("Hodan");
    expect(lastInput().founderPreferences).toEqual({ answerLength: "Concise", instructionsForThisAgent: "Compare prices per kilogram." });
    await ask("What is weak?", "critic");
    expect(lastInput().founderPreferences).toBeUndefined();
    expect(await teamActivity(amina.id)).toMatchObject({ critic: { count: 1, work: "Answered your question", business: "Laundry" } });
    expect(await teamActivity(bilal.id)).toEqual({});
    await send(RESET_AGENT, "DELETE", { agent: "financial_analyst" });
    expect((await view(id)).agentName).toBe("Financial Analyst");
    await deleteFounder(amina.id);
    expect(await AgentSettingModel.countDocuments()).toBe(0);
  });
  it("lets the founder choose the advisers of a debate", async () => {
    const body = { question: "Should I buy two machines now?", research: false };
    expect((await send(OPEN_BOARDROOM, "POST", {}, { ...body, advisers: ["market_researcher"] })).status).toBe(422);
    expect((await send(OPEN_BOARDROOM, "POST", {}, { ...body, advisers: ["critic", "market_researcher"] })).status).toBe(422);
    expect((await send(OPEN_BOARDROOM, "POST", {}, { ...body, advisers: ["market_researcher", "marketing_strategist"] })).status).toBe(201);
    await work();
    expect(ai.requests.some((r) => r.text.format.name === "boardroom_chair")).toBe(false);
    expect((await StepModel.find({ key: /^position/ })).map((s) => s.key).sort()).toEqual(["position:market_researcher", "position:marketing_strategist"]);
  });
});

describe("a fast answer", () => {
  it("can be read while it is written, by its owner only, and leaves no draft behind", async () => {
    const { data } = await send(START, "POST", {}, { agent: "project_manager", topic: null, text: "Explain it slowly" });
    const ids = { conversationId: data.id as string };
    expect((await send(DRAFT, "GET", ids)).data).toEqual({ draft: "" });
    const working = work();
    await vi.waitFor(async () => expect((await send(DRAFT, "GET", ids)).data.draft).toMatch(/^A lower price/), { timeout: 5_000 });
    getUser.mockResolvedValue(bilal);
    expect((await send(DRAFT, "GET", ids)).status).toBe(404);
    getUser.mockResolvedValue(amina);
    await working;
    expect((await send(DRAFT, "GET", ids)).data).toEqual({ draft: null });
    expect((await view(ids.conversationId)).messages.at(-1)?.text).toBe("A lower price needs more customers to earn the same.");
    expect((await StepModel.findOne({ key: "reply:project_manager" }))?.draft).toBeNull();
    expect(ai.requests.at(-1)).toMatchObject({ stream: true, reasoning: { effort: "low" }, model: "gpt-6.1-terra" });
  });

  it("explains missing credit at once, spends nothing, and works again after a click", async () => {
    ai.replyOnce("conversation_reply", { status: 429, body: { error: { type: "insufficient_quota", code: "credit_balance_exhausted", message: "x" } } });
    const id = await ask("How many bags do I need?");
    const { run } = await view(id);
    expect(run?.error).toBe("The AI service is temporarily unavailable. Please try again later.");
    expect(ai.requests).toHaveLength(1);
    expect((await CounterModel.find({ _id: /^ai-/ })).map((c) => c.value)).toEqual([0, 0, 0]);
    expect((await UsageModel.findOne())?.costMicros).toBe(0);
    await retryRun((await RunModel.findById(run?.id))!);
    await work();
    expect((await view(id)).messages).toHaveLength(2);
  });

  it("uses the second key when the first has no credit, and only then", async () => {
    getEnv().OPENAI_API_KEY_BACKUP = "sk-second";
    try {
      const empty = { status: 429, body: { error: { type: "insufficient_quota", code: "credit_balance_exhausted", message: "x" } } };
      ai.replyOnce("conversation_reply", empty);
      expect((await view(await ask("How many bags do I need?"))).messages).toHaveLength(2);
      expect(ai.keys).toEqual(["sk-test", "sk-second"]);
      expect(await UsageModel.countDocuments()).toBe(1); // one answer, counted once

      ai.reset();
      await ask("And per week?");
      expect(ai.keys).toEqual(["sk-test"]);

      ai.reset();
      ai.replyOnce("conversation_reply", empty, empty);
      const { run } = await view(await ask("And per day?"));
      expect(run?.error).toContain("temporarily unavailable");
      expect(ai.keys).toEqual(["sk-test", "sk-second"]);

      // Another kind of failure stays with the first key.
      ai.reset();
      ai.replyOnce("conversation_reply", { status: 500 });
      await ask("And per year?");
      expect(ai.keys).toEqual(["sk-test", "sk-test"]);
    } finally {
      delete getEnv().OPENAI_API_KEY_BACKUP;
    }
  });

  it("starts again when the connection is lost halfway", async () => {
    ai.replyOnce("conversation_reply", { cut: true });
    expect((await view(await ask("How many bags do I need?"))).messages).toHaveLength(2);
    expect(ai.requests).toHaveLength(2);
  });
});
