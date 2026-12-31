import { type Types, isValidObjectId } from "mongoose";
import { AGENTS, AGENT_IDS, type AgentId, type Claim, type Conclusion, type ReportContent } from "@/agents/agents";
import { ConversationModel, MessageModel } from "@/models/conversation";
import { CHOICES, DecisionModel } from "@/models/decision";
import { DocumentModel } from "@/models/document";
import { KnowledgeModel } from "@/models/knowledge";
import { ReportModel } from "@/models/report";
import { SourceModel } from "@/models/source";
import { StepModel } from "@/models/step";
import type { WorkspaceDoc } from "@/models/workspace";
import { AppError } from "./errors";
import { formatDate } from "./format-date";
import { INFORMATION_KINDS } from "./information-schema";
import { formatMoney } from "./money";

export const LIBRARY_KINDS = { plan: "Business plan", report: "Report", decision: "Decision", information: "Confirmed information", document: "Uploaded document", conversation: "Conversation" } as const;
export type LibraryKind = keyof typeof LIBRARY_KINDS;
export const SORTS = { newest: "Newest first", oldest: "Oldest first", name: "By name" } as const;

export type LibraryItem = { kind: LibraryKind; id: string; workspaceId: string; business: string; title: string; note: string; date: Date };
/** An item in a form that a page and a file can show in the same way. */
export type LibraryDocument = { title: string; about: string[]; parts: { heading: string; lines: string[] }[] };

const REPORT_STATUS = { draft: "Draft", approved: "Current", superseded: "Previous version", rejected: "Rejected" };
const MAX_PER_KIND = 300;

export async function listLibrary(workspaces: WorkspaceDoc[], filter: { query?: string; kind?: string; sort?: string }): Promise<LibraryItem[]> {
  const mine = { workspaceId: { $in: workspaces.map((w) => w._id as Types.ObjectId) } };
  const options = { sort: { createdAt: -1 } as const, limit: MAX_PER_KIND };
  const [reports, decisions, knowledge, documents, conversations] = await Promise.all([
    ReportModel.find(mine, "workspaceId runId agent version status createdAt", options).lean(),
    DecisionModel.find(mine, "workspaceId question choice createdAt", options).lean(),
    KnowledgeModel.find(mine, "workspaceId kind title createdAt", options).lean(),
    DocumentModel.find(mine, "workspaceId name confirmedAt createdAt", options).lean(),
    ConversationModel.find(mine, "workspaceId agent title updatedAt", options).lean(),
  ]);
  // A complete plan is the seven reports of one job. An update has only the reports that changed.
  const summaries = reports.filter((r) => r.agent === "project_manager" && reports.filter((other) => other.runId.equals(r.runId)).length === AGENT_IDS.length);
  const names = new Map(workspaces.map((w) => [w.id as string, w.name]));
  const item = (kind: LibraryKind, record: { _id: Types.ObjectId; workspaceId: Types.ObjectId }, title: string, note: string, date: Date): LibraryItem => ({
    kind, id: String(record._id), workspaceId: String(record.workspaceId), business: names.get(String(record.workspaceId)) ?? "", title, note, date,
  });
  const items = [
    ...summaries.map((r) => item("plan", { ...r, _id: r.runId }, `Business plan, version ${r.version}`, REPORT_STATUS[r.status], r.createdAt)),
    ...reports.map((r) => item("report", r, `${AGENTS[r.agent].report}, version ${r.version}`, REPORT_STATUS[r.status], r.createdAt)),
    ...decisions.map((d) => item("decision", d, d.question, CHOICES[d.choice], d.createdAt)),
    ...knowledge.map((k) => item("information", k, k.title, INFORMATION_KINDS[k.kind], k.createdAt)),
    ...documents.map((d) => item("document", d, d.name, d.confirmedAt ? "Text only, used in your plan" : "Text only", d.createdAt)),
    ...conversations.map((c) => item("conversation", c, c.title, AGENTS[c.agent].name, c.updatedAt)),
  ];
  const query = filter.query?.trim().toLowerCase() ?? "";
  const found = items.filter((i) => (!filter.kind || i.kind === filter.kind) && `${i.title} ${i.note} ${i.business}`.toLowerCase().includes(query));
  return found.sort(filter.sort === "name" ? (a, b) => a.title.localeCompare(b.title) : filter.sort === "oldest" ? (a, b) => +a.date - +b.date : (a, b) => +b.date - +a.date);
}

/** Reads one item. Every query is limited to the business, which was checked before. */
export async function loadItem(workspace: WorkspaceDoc, kind: string, id: string): Promise<LibraryDocument> {
  const missing = () => new AppError(404, "This item could not be found.");
  if (!isValidObjectId(id)) throw missing();
  const workspaceId = workspace._id;
  const mine = { _id: id, workspaceId };
  const money = (cents: number) => formatMoney(cents, workspace.currency);

  switch (kind) {
    case "plan": {
      const reports = await ReportModel.find({ runId: id, workspaceId }).lean();
      if (reports.length === 0) throw missing();
      const titles = await sourceTitles(workspaceId);
      // The summary comes first, because a reader wants the result before the details.
      const ordered = (["project_manager", ...AGENT_IDS.filter((a) => a !== "project_manager")] as AgentId[]).flatMap((a) => reports.find((r) => r.agent === a) ?? []);
      return {
        title: `Business plan: ${workspace.name}`,
        about: [formatDate(ordered[0]!.createdAt), REPORT_STATUS[ordered[0]!.status]],
        parts: ordered.flatMap((r) => reportParts(r.agent, r.content, titles, `${AGENTS[r.agent].report}: `)),
      };
    }
    case "report": {
      const report = await ReportModel.findOne(mine).lean();
      if (!report) throw missing();
      return {
        title: `${AGENTS[report.agent].report}: ${workspace.name}`,
        about: [`By the ${AGENTS[report.agent].name}`, `Version ${report.version}`, formatDate(report.createdAt), REPORT_STATUS[report.status]],
        parts: reportParts(report.agent, report.content, await sourceTitles(workspaceId)),
      };
    }
    case "decision": {
      const decision = await DecisionModel.findOne(mine).lean();
      if (!decision) throw missing();
      const step = await StepModel.findOne({ workspaceId, runId: decision.runId, key: "conclusion" }).lean();
      const conclusion = step?.output as Conclusion | undefined;
      return {
        title: decision.question,
        about: [workspace.name, formatDate(decision.createdAt)],
        parts: [
          { heading: "Your decision", lines: [CHOICES[decision.choice], decision.note] },
          { heading: "Recommendation at the time", lines: [decision.recommendation, conclusion?.summary ?? ""] },
          { heading: "Unresolved disagreements", lines: conclusion?.disagreements ?? [] },
          { heading: "Proposed next steps", lines: conclusion?.nextSteps.map((s) => `${s.title}. ${s.description}`) ?? [] },
        ],
      };
    }
    case "information": {
      const info = await KnowledgeModel.findOne(mine).lean();
      if (!info) throw missing();
      return {
        title: info.title,
        about: [INFORMATION_KINDS[info.kind], workspace.name, formatDate(info.createdAt)],
        parts: [{ heading: "Details", lines: [info.details] }, { heading: "Amounts", lines: info.costs.map((c) => `${c.label}: ${money(c.amountCents)}`) }],
      };
    }
    case "document": {
      const document = await DocumentModel.findOne(mine).lean();
      if (!document) throw missing();
      return {
        title: document.name,
        about: [workspace.name, `Uploaded ${formatDate(document.createdAt)}`, "This is the text that was read from your file. The original file is not stored"],
        parts: [{ heading: "Text", lines: document.text.split(/\n{2,}/) }],
      };
    }
    case "conversation": {
      const conversation = await ConversationModel.findOne(mine).lean();
      if (!conversation) throw missing();
      const messages = await MessageModel.find({ workspaceId, conversationId: id }).sort({ createdAt: 1, _id: 1 }).lean();
      return {
        title: conversation.title,
        about: [AGENTS[conversation.agent].name, workspace.name, formatDate(conversation.updatedAt)],
        parts: messages.map((m) => ({ heading: m.role === "founder" ? "You" : AGENTS[conversation.agent].name, lines: m.text.split(/\n{2,}/) })),
      };
    }
    default:
      throw missing();
  }
}

const BASIS = { source: "Web source", founder: "Provided by you", calculated: "Calculated result", recommendation: "Recommendation", assumption: "Unverified assumption" };

async function sourceTitles(workspaceId: Types.ObjectId) {
  const sources = await SourceModel.find({ workspaceId }).select("ref title url").lean();
  return new Map(sources.map((s) => [s.ref, `${s.title}, ${s.url}`]));
}

/** The labels stay, so that a printed assumption never looks like a fact. */
function reportParts(agent: AgentId, content: ReportContent, titles: Map<string, string>, prefix = "") {
  const line = (c: Claim) => `${c.text} [${[BASIS[c.basis], ...c.sourceRefs.flatMap((ref) => titles.get(ref) ?? [])].join("; ")}]`;
  return [
    { heading: `${prefix}Summary`, lines: [content.summary] },
    ...Object.entries(AGENTS[agent].sections).map(([key, label]) => ({ heading: prefix + label, lines: (content.sections[key] ?? []).map(line) })),
    { heading: `${prefix}Identified risks`, lines: (content.risks ?? []).map((r) => `${r.title} (${r.severity}): ${r.description} Recommended action: ${r.mitigation}`) },
    { heading: `${prefix}Proposed tasks`, lines: (content.tasks ?? []).map((t) => `${t.title}. ${t.description}`) },
    { heading: `${prefix}Missing information`, lines: content.missingInformation },
  ];
}

export const filledParts = (document: LibraryDocument) =>
  document.parts.map((p) => ({ ...p, lines: p.lines.map((l) => l.trim()).filter(Boolean) })).filter((p) => p.lines.length > 0);

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A page without scripts that every browser and Word can open and print. */
export function toHtml(document: LibraryDocument) {
  const parts = filledParts(document).map((p) => `<h2>${escape(p.heading)}</h2>\n${p.lines.map((l) => `<p>${escape(l).replaceAll("\n", "<br>")}</p>`).join("\n")}`);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(document.title)}</title>
<style>body{max-width:44rem;margin:2rem auto;padding:0 1rem;font:1rem/1.6 system-ui,sans-serif;color:#1a2423}h1{color:#004d4d;line-height:1.2}h2{margin-top:2rem;font-size:1.15rem;break-after:avoid}.about{color:#565f5b}</style></head>
<body><h1>${escape(document.title)}</h1><p class="about">${escape(document.about.join(". "))}.</p>
${parts.join("\n")}
<p class="about">Prepared with Aasaas. AI-generated advice can contain mistakes. Check important information.</p></body></html>`;
}

/** A name that every system accepts as a file. */
export const fileName = (title: string, extension: string) => `${title.normalize("NFKD").replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 60).toLowerCase() || "aasaas"}.${extension}`;
