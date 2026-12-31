import type { Model, Types } from "mongoose";
import { AuditLogModel } from "@/models/audit-log";
import { ConversationModel, MessageModel } from "@/models/conversation";
import { DecisionModel } from "@/models/decision";
import { DocumentModel } from "@/models/document";
import { FinanceModel } from "@/models/finance";
import { KnowledgeModel } from "@/models/knowledge";
import { MemoryModel } from "@/models/memory";
import { ReportModel } from "@/models/report";
import { RiskModel } from "@/models/risk";
import { ScenarioModel } from "@/models/scenario";
import { SourceModel } from "@/models/source";
import { StepModel } from "@/models/step";
import { TaskModel } from "@/models/task";
import type { WorkspaceDoc } from "@/models/workspace";

/** What a founder can take along. Internal records such as job leases are left out. */
const EXPORTED = {
  reports: ReportModel, finances: FinanceModel, tasks: TaskModel, risks: RiskModel, decisions: DecisionModel,
  confirmedInformation: KnowledgeModel, documents: DocumentModel, sources: SourceModel, history: AuditLogModel,
  conversations: ConversationModel, messages: MessageModel, memories: MemoryModel, scenarios: ScenarioModel,
} as unknown as Record<string, Model<{ workspaceId: Types.ObjectId }>>;

export async function exportWorkspace(workspace: WorkspaceDoc) {
  const hidden = "-__v -workspaceId -stepId -originKey -userId";
  const parts = await Promise.all(
    Object.entries(EXPORTED).map(async ([name, model]) => [name, await model.find({ workspaceId: workspace._id }).select(hidden).lean()] as const),
  );
  const debates = await StepModel.find({ workspaceId: workspace._id, status: "completed", key: /^(position|review|critique|conclusion)/ }).select("runId key output finishedAt -_id").lean();
  const profile = await workspace.model("Workspace").findById(workspace._id).select("-__v -ownerId").lean();
  return { profile, ...Object.fromEntries(parts), debates };
}
