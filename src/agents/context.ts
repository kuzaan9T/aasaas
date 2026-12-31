import type { Types } from "mongoose";
import { formatMoney } from "@/lib/money";
import { COST_TYPES, type FinanceInputs, SCENARIOS, SCENARIO_NAMES, calculateFinance } from "@/lib/finance";
import { STAGES } from "@/lib/workspace-schema";
import { DecisionModel } from "@/models/decision";
import { FinanceModel, toFinanceInputs } from "@/models/finance";
import { KnowledgeModel } from "@/models/knowledge";
import { ReportModel } from "@/models/report";
import type { RunDoc } from "@/models/run";
import { SourceModel } from "@/models/source";
import { StepModel } from "@/models/step";
import type { WorkspaceDoc } from "@/models/workspace";
import { AGENTS, type AgentId, type Figures, numbersIn } from "./agents";

/**
 * Collects what an agent may know about this business. Every query is limited to
 * one workspace. Agents never read the database themselves.
 */
export async function buildContext(workspace: WorkspaceDoc, run: RunDoc) {
  const workspaceId = workspace._id;
  const [knowledge, decisions, sources, reports, answers, finance] = await Promise.all([
    KnowledgeModel.find({ workspaceId }).sort({ createdAt: -1 }).limit(20).lean(),
    DecisionModel.find({ workspaceId }).sort({ createdAt: -1 }).limit(10).lean(),
    SourceModel.find({ workspaceId }).sort({ retrievedAt: -1 }).limit(40).lean(),
    latestReports(workspaceId, run._id),
    StepModel.findOne({ runId: run._id, key: "answers", status: "completed" }).lean(),
    currentFinance(workspaceId, run),
  ]);
  const money = (cents: number) => formatMoney(cents, workspace.currency);
  const calculated = finance && describeFinance(finance, money);

  return {
    knownRefs: new Set(sources.map((s) => s.ref)),
    figures: finance && calculated && figuresOf(finance, calculated),
    data: {
      today: new Date().toISOString().slice(0, 10),
      business: {
        name: workspace.name,
        idea: workspace.idea,
        stage: STAGES[workspace.stage],
        industry: workspace.industry || "not given",
        location: [workspace.city, workspace.country].filter(Boolean).join(", ") || "not given",
        currency: workspace.currency,
        budget: workspace.budgetCents == null ? "not given" : money(workspace.budgetCents),
        customers: workspace.targetCustomers || "not given",
        goals: workspace.goals || "not given",
        limits: workspace.constraints || "not given",
      },
      founderAnswers: answers?.output ?? [],
      confirmedInformation: knowledge.map((k) => ({
        kind: k.kind,
        title: k.title,
        details: k.details,
        amounts: k.costs.map((c) => `${c.label}: ${money(c.amountCents)} (${c.type})`),
        date: k.createdAt.toISOString().slice(0, 10),
      })),
      founderDecisions: decisions.map(({ question, recommendation, choice, note }) => ({ question, recommendation, choice, note })),
      sources: sources.map(({ ref, title, url, excerpt, publishedAt }) => ({ ref, title, url, excerpt, publishedAt })),
      reports: Object.fromEntries(
        reports.map((r) => [AGENTS[r.agent].name, { summary: r.content.summary, sections: r.content.sections, missing: r.content.missingInformation }]),
      ),
      calculatedFinances: calculated,
    },
  };
}

/** The draft of this run if there is one, otherwise the approved report. */
async function latestReports(workspaceId: Types.ObjectId, runId: Types.ObjectId) {
  const found = await ReportModel.find({ workspaceId, $or: [{ runId }, { status: "approved" }] }).sort({ version: 1 }).lean();
  return [...new Map(found.map((r) => [r.agent, r])).values()];
}

/** Figures for this run: updated ones, then the founder's current ones, then this run's proposal. */
async function currentFinance(workspaceId: Types.ObjectId, run: RunDoc): Promise<FinanceInputs | null> {
  if (run.input.finance) return run.input.finance;
  const saved = await FinanceModel.findOne({ workspaceId });
  if (saved) return toFinanceInputs(saved);
  const draft = await ReportModel.findOne({ runId: run._id, agent: "financial_analyst" satisfies AgentId }).lean();
  return draft?.content.finance ?? null;
}

/** Said to the agents and shown beside each amount in a report. */
const BASIS_WORDS = { source: "web source", founder: "provided by you", assumption: "assumption", actual: "confirmed" } as const;

/** Results as text, so that agents quote them and do not calculate. */
export function describeFinance(inputs: FinanceInputs, money: (cents: number) => string) {
  const result = calculateFinance(inputs);
  return {
    oneSaleIs: inputs.unitName,
    price: money(inputs.priceCents),
    costs: inputs.costs.map((c) => `${c.label}: ${money(c.amountCents)} (${COST_TYPES[c.type].toLowerCase()}, ${BASIS_WORDS[c.basis]})`),
    startingCosts: money(result.startupCents),
    fixedCostsPerMonth: money(result.fixedCents),
    earnedPerSaleAfterVariableCosts: money(result.marginCents),
    breakEven: result.breakEvenUnits === null ? "not reached, because each sale does not cover its own variable costs" : `${result.breakEvenUnits} sales per month`,
    scenarios: Object.fromEntries(
      SCENARIOS.map((name) => {
        const s = result.scenarios[name];
        return [SCENARIO_NAMES[name], `${s.units} sales per month, monthly profit before tax ${money(s.profitCents)}, funding required in the first year ${money(s.cashNeededCents)}`];
      }),
    ),
  };
}

export function figuresOf(inputs: FinanceInputs, { oneSaleIs, price, costs, ...results }: ReturnType<typeof describeFinance>): Figures {
  const given = numbersIn([oneSaleIs, price, costs, Object.values(inputs.monthlyUnits)]);
  return { inputs: new Set(given), all: new Set([...given, ...numbersIn(results)]) };
}
