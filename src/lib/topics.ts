import { type Types, isValidObjectId } from "mongoose";
import { AGENTS, type AgentId } from "@/agents/agents";
import { ReportModel } from "@/models/report";
import { RiskModel } from "@/models/risk";
import { RunModel } from "@/models/run";
import { StepModel } from "@/models/step";
import { TaskModel } from "@/models/task";
import type { Topic } from "./chat-schema";
import { AppError } from "./errors";

export type LoadedTopic = { label: string; agent: AgentId; content: unknown };

/** Reads what the founder asks about. Every query is limited to the business, so an id of someone else finds nothing. */
export async function loadTopic(workspaceId: Types.ObjectId, { kind, id, part }: Topic): Promise<LoadedTopic> {
  const missing = () => new AppError(404, "The item you asked about no longer exists.");
  if (kind === "finance") return { label: "Finances", agent: "financial_analyst", content: "The question is about calculatedFinances." };
  if (!isValidObjectId(id)) throw missing();
  const mine = { _id: id, workspaceId };

  if (kind === "report") {
    const report = await ReportModel.findOne(mine).lean();
    if (!report) throw missing();
    const { report: name, sections } = AGENTS[report.agent];
    const section = (sections as Record<string, string>)[part];
    return {
      label: section ? `${name}: ${section}` : name,
      agent: report.agent,
      content: section ? report.content.sections[part] : report.content.summary,
    };
  }
  if (kind === "statement") {
    const agent = part.split(":")[1] ?? "project_manager";
    if (!/^((position|review):\w+|critique:critic|conclusion)$/.test(part) || !(agent in AGENTS)) throw missing();
    const [run, step] = await Promise.all([
      RunModel.findOne({ ...mine, kind: "boardroom" }).lean(),
      StepModel.findOne({ workspaceId, runId: id, key: part, status: "completed" }).lean(),
    ]);
    if (!run || !step) throw missing();
    return { label: `Boardroom: ${run.input.question}`, agent: agent as AgentId, content: { question: run.input.question, statement: step.output } };
  }
  if (kind === "risk") {
    const risk = await RiskModel.findOne(mine).lean();
    if (!risk) throw missing();
    const { title, description, severity, mitigation, status } = risk;
    return { label: `Risk: ${title}`, agent: "critic", content: { title, description, severity, mitigation, status } };
  }
  const task = await TaskModel.findOne(mine).lean();
  if (!task) throw missing();
  const { title, description, priority, status, milestone, dueDate } = task;
  return { label: `Task: ${title}`, agent: "project_manager", content: { title, description, priority, status, milestone, dueDate } };
}

/** The page on which the founder finds it again. */
export function topicPath(base: string, { kind, id }: Topic) {
  return { report: `${base}/plan?report=${id}`, finance: `${base}/finances`, statement: `${base}/boardroom/${id}`, risk: `${base}/risks`, task: `${base}/tasks` }[kind];
}
