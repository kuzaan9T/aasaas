import { type DebateStep, buildDebate } from "@/lib/debate";
import { type FinanceInputs, calculateFinance } from "@/lib/finance";

// The example on the home page. We wrote it, and the page says so. It is shown with
// the same components and calculated with the same code as a real business.

export const question = "Should I buy two washing machines now, or pay an existing laundry for each bag?";

const steps: DebateStep[] = [
  {
    key: "position:operations_planner",
    status: "completed",
    output: {
      recommendation: "Pay a laundry for each bag for the first three months.",
      reasoning: "Machines need water, power and a room. You have not confirmed any of the three yet.",
      evidence: [
        { text: "You can work six hours a day, mostly in the morning.", basis: "founder", sourceRefs: [] },
        { text: "A laundry nearby has time for 80 more bags a month.", basis: "assumption", sourceRefs: [] },
      ],
      risks: ["The laundry may be slow on busy days."],
      missingInformation: ["A written price from one laundry"],
    },
  },
  {
    key: "position:financial_analyst",
    status: "completed",
    output: {
      recommendation: "Buy one machine as soon as you open.",
      reasoning: "Paying for each bag takes half of your price, so every sale leaves you little.",
      evidence: [
        { text: "You have USD 1,000 to start with.", basis: "founder", sourceRefs: [] },
        { text: "A used machine costs about USD 400.", basis: "assumption", sourceRefs: [] },
      ],
      risks: ["A repair could use up the money that is left."],
      missingInformation: ["The price of water"],
    },
  },
  {
    key: "review:operations_planner",
    status: "completed",
    output: {
      responses: [{ to: "Financial Analyst", stance: "disagree", comment: "A machine without a confirmed water supply earns nothing. Check the water first, then talk about buying." }],
      changedMind: false,
      finalRecommendation: "Start with a laundry partner.",
    },
  },
  {
    key: "review:financial_analyst",
    status: "completed",
    output: {
      responses: [{ to: "Operations Planner", stance: "partly", comment: "You are right about the water. But three months is only a date. The number of bags should decide when to buy." }],
      changedMind: true,
      finalRecommendation: "Start with a partner, and buy a machine at 80 bags a month.",
    },
  },
];
export const { advisers } = buildDebate(steps);

export const conclusion = {
  recommendation: "Do not buy machines yet. Pay a laundry for each bag until you sell 80 bags a month.",
  summary: "Both advisers now agree to begin with a partner. They still differ on when to buy the first machine.",
  disagreements: ["Whether to review after three months or at 80 bags"],
  evidenceNeeded: ["A written price from one laundry"],
};

const cost = (label: string, type: "startup" | "fixed" | "variable", amountCents: number) => ({ label, type, amountCents, basis: "assumption" as const, sourceRefs: [] });
const figures: FinanceInputs = {
  unitName: "bag of laundry",
  priceCents: 600,
  monthlyUnits: { conservative: 60, base: 100, optimistic: 160 },
  costs: [cost("Motorbike deposit", "startup", 40_000), cost("Rider and phone", "fixed", 17_500), cost("Laundry partner", "variable", 300), cost("Fuel", "variable", 50)],
};
export const finance = calculateFinance(figures);
