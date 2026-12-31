import type { z } from "zod";
import {
  AGENTS,
  AGENT_IDS,
  ADVISERS,
  FOUNDER_RULE,
  VIEWPOINTS,
  type AgentId,
  type Figures,
  type Position,
  type RawFinanceChange,
  type RawReport,
  type ReportContent,
  chairSchema,
  checkReport,
  checkTasks,
  conclusionSchema,
  critiqueSchema,
  extractionSchema,
  instructionsFor,
  positionSchema,
  questionsSchema,
  replySchema,
  reportSchema,
  reviewSchema,
  searchPlanSchema,
  toFinance,
  verifyClaims,
} from "@/agents/agents";
import { type AskOptions, askAi } from "@/agents/ai";
import { buildContext } from "@/agents/context";
import { searchWeb } from "@/agents/search";
import { memoryText } from "@/lib/chat-schema";
import { AppError } from "@/lib/errors";
import { type CostItem, type FinanceChange, applyChange, compareFinance } from "@/lib/finance";
import { announceRun } from "@/lib/notifications";
import { loadTopic } from "@/lib/topics";
import { ConversationModel, MessageModel } from "@/models/conversation";
import { DocumentModel } from "@/models/document";
import { FinanceModel, toFinanceInputs } from "@/models/finance";
import { KnowledgeModel } from "@/models/knowledge";
import { MemoryModel } from "@/models/memory";
import { ReportModel } from "@/models/report";
import { type RunDoc, RunModel } from "@/models/run";
import { type StepDoc, StepModel } from "@/models/step";
import { type WorkspaceDoc, WorkspaceModel } from "@/models/workspace";
import { addSteps, completeFounderStep, draftSaver } from "./engine";
import type { StepHandler } from "./process-step";

const MAX_QUESTIONS = 5;
const MAX_SEARCHES = 6;
const SEARCH_ROUNDS = 2;
const MAX_ADVISERS = 3;
const MAX_REPLY_TOKENS = 4_000;
/** Earlier messages an agent receives word for word. Older ones are only in the summary. */
const RECENT_MESSAGES = 6;

type Job = { step: StepDoc; run: RunDoc; workspace: WorkspaceDoc; signal: AbortSignal };
/** A step key is "name" or "name:agent", for example "report:critic". */
type Work = (job: Job, agent: AgentId) => Promise<unknown>;

const WORK: Record<string, Work> = { intake, report, chair, research, position, review, critique, conclusion, extract, reply };

export function findHandler(key: string): StepHandler | undefined {
  const [name = "", agent = "project_manager"] = key.split(":");
  const work = WORK[name];
  if (!work || !AGENT_IDS.includes(agent as AgentId)) return undefined;
  return async (step, signal) => {
    const [run, workspace] = await Promise.all([
      RunModel.findById(step.runId),
      WorkspaceModel.findById(step.workspaceId),
    ]);
    if (!run || !workspace) throw new AppError(404, "This business was deleted.");
    return work({ step, run, workspace, signal }, agent as AgentId);
  };
}

function ask<T extends z.ZodType>(
  job: Job,
  agent: AgentId,
  task: string,
  input: object,
  schemaName: string,
  schema: T,
  check?: AskOptions<T>["check"],
) {
  const personal = { ...job.run.input.founder, ...job.run.input.team?.[agent] };
  // Copying a document must not depend on who reads it.
  const founder = schemaName === "document_extraction" || Object.keys(personal).length === 0 ? undefined : personal;
  const isConversation = job.run.kind === "conversation";
  return askAi({
    spender: { workspaceId: job.workspace._id, runId: job.run._id, isConversation },
    // A founder waits for this answer, so it uses the faster model and is shown while it is written.
    ...(isConversation && { maxOutputTokens: MAX_REPLY_TOKENS, onDraft: draftSaver(job.step) }),
    tier: isConversation ? "standard" : AGENTS[agent].tier,
    instructions: instructionsFor(agent, founder ? `${task}\n\n${FOUNDER_RULE}` : task),
    input: founder ? { ...input, founderPreferences: founder } : input,
    schema,
    schemaName,
    check,
    signal: job.signal,
  });
}

/** The Project Manager asks for missing facts before the others start. */
async function intake(job: Job) {
  const { data } = await buildContext(job.workspace, job.run);
  const { questions } = await ask(
    job,
    "project_manager",
    `List at most ${MAX_QUESTIONS} short questions whose answers would change the plan and that only the founder can answer. Do not ask for anything already given. An empty list is fine.`,
    data,
    "intake_questions",
    questionsSchema,
  );
  const selected = questions.slice(0, MAX_QUESTIONS);
  if (selected.length === 0) {
    await completeFounderStep(job.run._id, "answers", []);
  } else {
    const asked = await RunModel.updateOne(
      { _id: job.run._id, status: "running" },
      { $set: { questions: selected, status: "awaiting_information" } },
    );
    if (asked.modifiedCount === 1) await announceRun(job.run, "awaiting_information");
  }
  return { questions: selected };
}

/** The agent chooses its searches, reads the results and may then search once more. */
async function searchFor(job: Job, goal: string) {
  const done: { query: string; results: { title: string; excerpt: string }[] }[] = [];
  for (let round = 0; round < SEARCH_ROUNDS && done.length < MAX_SEARCHES; round++) {
    const { data } = await buildContext(job.workspace, job.run);
    const { queries } = await ask(
      job,
      "market_researcher",
      `${goal} Choose up to 3 web searches in the language most likely to give results. Search the founder's own city first, then comparable places nearby. Return no searches when the results are already enough.`,
      { business: data.business, goal, searchesDone: done },
      "search_plan",
      searchPlanSchema,
    );
    const next = queries.slice(0, Math.min(3, MAX_SEARCHES - done.length));
    if (next.length === 0) break;
    for (const query of next) {
      const results = await searchWeb({ workspaceId: job.workspace._id, runId: job.run._id }, query, job.signal);
      done.push({ query, results: results.map(({ title, excerpt }) => ({ title, excerpt })) });
    }
  }
  return done.map(({ query, results }) => ({ query, found: results.length }));
}

async function report(job: Job, agent: AgentId) {
  const saved = await ReportModel.findOne({ stepId: job.step._id });
  if (saved) return { reportId: saved.id }; // an earlier attempt saved it before stopping

  const isUpdate = job.run.kind === "update";
  const searches =
    agent === "market_researcher"
      ? await searchFor(job, isUpdate ? "Check the newly confirmed information." : "Find competitors, prices and customers for this business.")
      : [];
  const { data, knownRefs, figures } = await buildContext(job.workspace, job.run);
  const newInformation = job.run.input.knowledgeId ? await KnowledgeModel.findById(job.run.input.knowledgeId).lean() : null;
  // After the first approval the figures belong to the founder, and agents only explain them.
  const proposeFinance = !isUpdate && !(await FinanceModel.exists({ workspaceId: job.workspace._id }));
  const raw = await ask(
    job,
    agent,
    isUpdate
      ? `New confirmed information has arrived. Write a new version of your "${AGENTS[agent].report}" report. Keep what is still true, change what the new information affects, and list each difference in changes.${agent === "project_manager" ? " Propose tasks only for new work." : ""}`
      : `Write your "${AGENTS[agent].report}" report.${agent === "project_manager" ? " Propose 5 to 12 concrete tasks in the order they should be done." : ""}`,
    { ...data, searches, newInformation: newInformation && { kind: newInformation.kind, title: newInformation.title, details: newInformation.details } },
    `${agent}_report`,
    reportSchema(agent, { proposeFinance }),
    checkReport,
  );
  return { reportId: await saveReport(job, agent, toContent(raw, knownRefs, figures)) };
}

function toContent({ finance, sections, ...rest }: RawReport, known: Set<string>, figures: Figures | null): ReportContent {
  return {
    ...rest,
    sections: Object.fromEntries(Object.entries(sections).map(([key, items]) => [key, verifyClaims(items, known, figures)])),
    ...(finance && { finance: toFinance(finance, known) }),
  };
}

/** Saves a draft with the next version number. The unique step id allows only one report per step. */
async function saveReport({ step, run, workspace }: Job, agent: AgentId, content: ReportContent): Promise<string> {
  const workspaceId = workspace._id;
  for (let attempt = 0; attempt < 5; attempt++) {
    const latest = await ReportModel.findOne({ workspaceId, agent }).sort({ version: -1 }).select("version");
    try {
      const saved = await ReportModel.create({
        workspaceId, runId: run._id, stepId: step._id, agent, content, version: (latest?.version ?? 0) + 1,
      });
      return saved.id;
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const existing = await ReportModel.findOne({ stepId: step._id });
      if (existing) return existing.id;
      // Otherwise another run took this version number, so try the next one.
    }
  }
  throw new Error("The report could not be saved.");
}

// ---------------------------------------------------------------- Boardroom

/** Chooses who takes part, then adds the rounds. The number of rounds is fixed, so a debate always ends. */
async function chair(job: Job) {
  const { question, research: withResearch, advisers: chosen } = job.run.input;
  const { data } = await buildContext(job.workspace, job.run);
  const choice = chosen ? { advisers: chosen, reason: "" } : await ask(
    job,
    "project_manager",
    `Choose the 2 or 3 advisers whose knowledge matters most for the founder's question. Prefer advisers who judge it by different measures, so that the real trade-offs are heard. In reason, say what each one adds. Available: ${ADVISERS.join(", ")}.`,
    { question, business: data.business },
    "boardroom_chair",
    chairSchema,
    ({ advisers }) => (new Set(advisers).size < 2 ? ["Choose at least 2 different advisers."] : []),
  );
  const advisers = [...new Set(choice.advisers)].slice(0, MAX_ADVISERS);
  const positions = advisers.map((id) => `position:${id}`);
  const reviews = advisers.map((id) => `review:${id}`);
  await addSteps(job.run, [
    ...(withResearch ? [{ key: "research:market_researcher", dependsOn: ["chair"] }] : []),
    ...positions.map((key) => ({ key, dependsOn: [withResearch ? "research:market_researcher" : "chair"] })),
    { key: "critique:critic", dependsOn: positions },
    ...reviews.map((key) => ({ key, dependsOn: positions })),
    { key: "conclusion", dependsOn: ["critique:critic", ...reviews] },
  ]);
  return { advisers, reason: choice.reason };
}

async function research(job: Job) {
  const { question, note } = job.run.input;
  return { searches: await searchFor(job, `Find evidence for this decision: ${question} ${note ?? ""}`.trim()) };
}

/**
 * Round 1. Each adviser answers alone, without seeing the others. From the plan an adviser
 * receives only their own report. With the finished summary in front of them, all would repeat it.
 */
async function position(job: Job, agent: AgentId) {
  const { data, knownRefs, figures } = await buildContext(job.workspace, job.run);
  const { name } = AGENTS[agent];
  const own = data.reports[name];
  const answer = await ask(
    job,
    agent,
    `Take your own position on the founder's question. Judge it by this measure: ${VIEWPOINTS[agent]} First compare the options by that measure, then choose the one that serves it best, even if other fields may see it differently. Another adviser speaks for them. The options can be combined or put in order, but say clearly which comes first. In reasoning, give 2 to 4 sentences with the reasons only your field can give. Question the assumptions in the plan and in the question itself. Do not exaggerate to seem different.`,
    { question: job.run.input.question, founderNote: job.run.input.note, ...data, reports: own && { [name]: own } },
    "boardroom_position",
    positionSchema,
  );
  return { ...answer, evidence: verifyClaims(answer.evidence, knownRefs, figures) };
}

/** Earlier contributions of this session, by agent name. */
async function contributions(job: Job, prefix: string) {
  const steps = await StepModel.find({ runId: job.run._id, status: "completed", key: new RegExp(`^${prefix}:`) }).lean();
  return steps.map((s) => ({ agent: AGENTS[s.key.split(":")[1] as AgentId].name, ...(s.output as Position) }));
}

/** Round 2. Advisers answer each other, and the Critic checks everyone. */
async function review(job: Job, agent: AgentId) {
  const { data } = await buildContext(job.workspace, job.run);
  return ask(
    job,
    agent,
    `Respond to each of the other positions. You are the ${AGENTS[agent].name}; do not respond to yourself. Keep judging by your own measure: ${VIEWPOINTS[agent]} First find the weakest point of that position. In comment, say what follows from it and answer their reasons, without repeating the weakest point or what you share. Answer "agree" only when you would change nothing, "partly" when you would change a figure, condition or order, and "disagree" when you would decide differently. Use facts from the input, not opinion alone. Never invent a disagreement. Change your mind when their evidence is better, and only then.`,
    { question: job.run.input.question, positions: await contributions(job, "position"), business: data.business, calculatedFinances: data.calculatedFinances },
    "boardroom_review",
    reviewSchema,
  );
}
async function critique(job: Job) {
  const { data } = await buildContext(job.workspace, job.run);
  return ask(
    job,
    "critic",
    "Check every position in this debate. Look first for an assumption that all advisers share and nobody questioned, and for an option nobody compared.",
    { question: job.run.input.question, positions: await contributions(job, "position"), business: data.business, calculatedFinances: data.calculatedFinances, sources: data.sources },
    "boardroom_critique",
    critiqueSchema,
  );
}

/** Round 3. One recommendation, with the disagreements left visible. */
async function conclusion(job: Job) {
  const { data } = await buildContext(job.workspace, job.run);
  return ask(
    job,
    "project_manager",
    "Conclude the debate for the founder. In summary, say where the advisers agreed and differed. Decide by the strength of the evidence, not by the number of votes, and justify the decision. Do not hide disagreement: list every point the advisers still see differently. If they all agree, leave the list empty and say in summary what nobody has proved. In evidenceNeeded, name the finding that would change the decision. Give 2 to 5 next steps, in order of urgency.",
    {
      question: job.run.input.question,
      positions: await contributions(job, "position"),
      reviews: await contributions(job, "review"),
      critique: await contributions(job, "critique"),
      business: data.business,
      calculatedFinances: data.calculatedFinances,
    },
    "boardroom_conclusion",
    conclusionSchema,
    ({ nextSteps }) => checkTasks(nextSteps),
  );
}

// ---------------------------------------------------------------- Conversations

/** Answers one private question. The agent receives what belongs to the question, not the whole business. */
async function reply(job: Job, agent: AgentId) {
  const { workspace, run, step } = job;
  const workspaceId = workspace._id;
  const saved = await MessageModel.findOne({ runId: run._id });
  if (saved) return { messageId: saved.id }; // an earlier attempt saved it before stopping
  const conversation = await ConversationModel.findOne({ _id: run.input.conversationId, workspaceId });
  if (!conversation) throw new AppError(404, "This conversation was deleted.");

  const recent = (await MessageModel.find({ conversationId: conversation._id }).sort({ createdAt: -1, _id: -1 }).limit(RECENT_MESSAGES + 1).lean()).reverse();
  const question = recent.pop();
  if (question?.role !== "founder") throw new AppError(404, "This question was deleted.");
  const [{ data, knownRefs, figures }, topic, finance] = await Promise.all([
    buildContext(workspace, run),
    conversation.topic && loadTopic(workspaceId, conversation.topic),
    FinanceModel.findOne({ workspaceId }),
  ]);
  const canChangeFinance = agent === "financial_analyst" && finance !== null;
  const own = data.reports[AGENTS[agent].name];
  const summary = data.reports[AGENTS.project_manager.name]?.summary;
  const cited = JSON.stringify([topic?.content, own]);

  const answer = await ask(
    job,
    agent,
    `The founder asks you something in a private conversation. Answer the question itself, in at most 150 words unless founderPreferences asks for detailed answers. When there is a topic, the question is about that text. Use earlierMessages only to understand the question. If another specialist knows this better, answer what you can and say whom to ask. If a fact is missing, say which one and how the founder can find it. You cannot search the web, start work or change anything here. When needed, tell the founder where to do it: new facts and documents in Updates, a hard choice between options in the Boardroom, prices and costs in Finances, work to do in Tasks. In memory, never write anything about other people, contact details, passwords or account numbers.${
      canChangeFinance
        ? " When the founder asks what happens if a price, sales or a cost changes, fill in financeChange with only the values that change. The application then calculates the results and shows them below your answer, so do not state new results and say what the change depends on instead. An amount marked confirmed was really paid or quoted: do not change it. Leave financeChange null for every other question."
        : ""
    }`,
    {
      topic: topic && { name: topic.label, text: topic.content },
      earlierConversation: conversation.summary,
      earlierMessages: recent.map((m) => ({ from: m.role === "founder" ? "founder" : "you", text: m.text })),
      today: data.today,
      business: data.business,
      confirmedInformation: data.confirmedInformation.slice(0, 10),
      founderDecisions: data.founderDecisions.slice(0, 5),
      calculatedFinances: data.calculatedFinances,
      planSummary: summary,
      yourReport: own,
      sources: data.sources.filter((s) => new RegExp(`"${s.ref}"`).test(cited)),
      question: question.text,
    },
    "conversation_reply",
    replySchema({ canChangeFinance }),
    (value) => checkReply(value.answer, value.financeChange, finance),
  );

  const before = finance && toFinanceInputs(finance);
  const after = before && answer.financeChange && applyChange(before, toChange(answer.financeChange));
  const changes = before && after && compareFinance(before, after, String).length > 0;
  const remember = answer.memory && memoryText.safeParse(answer.memory.text).success ? { scope: answer.memory.scope, text: answer.memory.text.trim() } : null;
  const userId = workspace.ownerId;
  const isKnown = remember && (await MemoryModel.exists({ userId, text: remember.text }));
  // Also proves that the conversation was not deleted while the agent was thinking.
  const kept = await ConversationModel.updateOne({ _id: conversation._id }, { $set: { summary: answer.summary.slice(0, 1500), updatedAt: new Date() } });
  if (kept.matchedCount === 0) throw new AppError(404, "This conversation was deleted.");
  if (remember && !isKnown) {
    // The step's own id, so that a repeated step does not suggest it twice.
    await MemoryModel.updateOne(
      { _id: step._id },
      { $setOnInsert: { ...remember, userId, workspaceId: remember.scope === "personal" ? null : workspaceId, conversationId: conversation._id, source: agent, status: "suggested" } },
      { upsert: true },
    );
  }
  const message = await MessageModel.create({
    workspaceId, conversationId: conversation._id, runId: run._id, role: "agent",
    text: answer.answer,
    basedOn: verifyClaims(answer.basedOn.slice(0, 4), knownRefs, figures),
    proposal: changes ? { reason: question.text, before, after, basedOn: finance.updatedAt, status: "open" } : null,
    ...(remember && !isKnown && { memoryId: step._id }),
  });
  return { messageId: message.id };
}

const cents = (amount: number) => Math.round(amount * 100);
const toChange = ({ price, monthlyUnits, costs }: RawFinanceChange): FinanceChange => ({
  priceCents: price === null ? null : cents(price),
  monthlyUnits: monthlyUnits && { conservative: Math.round(monthlyUnits.conservative), base: Math.round(monthlyUnits.base), optimistic: Math.round(monthlyUnits.optimistic) },
  costs: costs.map(({ label, type, amount }) => ({ label, type, amountCents: amount === null ? null : cents(amount) })),
});

function checkReply(answer: string, change: RawFinanceChange | null | undefined, finance: { costs: CostItem[] } | null) {
  const problems = answer.trim() ? [] : ["answer must not be empty."];
  if (!change) return problems;
  const { price, monthlyUnits, costs } = change;
  const numbers = [price ?? 0, ...Object.values(monthlyUnits ?? {}), ...costs.map((c) => c.amount ?? 0)];
  if (numbers.some((n) => !Number.isFinite(n) || n < 0 || n > 1e9)) problems.push("financeChange must not contain negative or impossible numbers.");
  const confirmed = (finance?.costs ?? []).filter((c) => c.basis === "actual").map((c) => c.label.trim().toLowerCase());
  if (costs.some((c) => confirmed.includes(c.label.trim().toLowerCase()))) problems.push("financeChange must not change an amount marked confirmed. Explain it in the answer instead.");
  return problems;
}

// ---------------------------------------------------------------- Documents

/** Reads amounts and facts from an uploaded document. The founder checks them before they are used. */
async function extract(job: Job) {
  const document = await DocumentModel.findOne({ _id: job.run.input.documentId, workspaceId: job.workspace._id });
  if (!document) throw new AppError(404, "The document was deleted.");
  const extracted = await ask(
    job,
    "project_manager",
    "Read this document the founder uploaded. Copy its facts and amounts exactly. Do not estimate, convert or add anything that is not written in it. If it has no amounts, leave costs empty.",
    { businessCurrency: job.workspace.currency, documentName: document.name, documentText: document.text },
    "document_extraction",
    extractionSchema,
    ({ costs }) => (costs.some((c) => c.amount < 0) ? ["Amounts must not be negative."] : []),
  );
  await DocumentModel.updateOne({ _id: document._id }, { $set: { extracted } });
  return { documentId: document.id };
}
