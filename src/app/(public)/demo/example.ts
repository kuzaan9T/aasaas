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
      options: [
        { option: "Pay a laundry for each bag", strength: "You can open without a room, water or power of your own.", weakness: "The laundry controls the quality and the delivery time." },
        { option: "Buy two machines now", strength: "You control the quality of every bag.", weakness: "One day without water or power stops all orders." },
      ],
      recommendation: "Pay a laundry for each bag for the first three months.",
      reasoning: "Machines need water, power and a room. None of these has been confirmed.",
      tradeOff: "You earn less on each bag and depend on another business to keep your promises.",
      wouldChangePosition: ["If a room with reliable water and power is confirmed, one machine becomes practical sooner."],
      evidence: [
        { text: "You can work six hours a day, mostly in the morning.", basis: "founder", sourceRefs: [] },
        { text: "A nearby laundry has capacity for 80 more bags per month.", basis: "assumption", sourceRefs: [] },
      ],
      risks: ["The laundry may be slow on busy days."],
      missingInformation: ["A written price from one laundry"],
    },
  },
  {
    key: "position:financial_analyst",
    status: "completed",
    output: {
      options: [
        { option: "Buy one machine", strength: "More of each price stays with you.", weakness: "Part of the budget is spent before the first sale." },
        { option: "Pay a laundry for each bag", strength: "No money is tied up in equipment.", weakness: "Half of your price goes to the laundry." },
      ],
      recommendation: "Buy one machine as soon as you open.",
      reasoning: "Paying for each bag takes half of your price, which leaves a small margin on every sale.",
      tradeOff: "Less money remains for a slow first month.",
      wouldChangePosition: ["If fewer than 80 bags per month are likely, paying for each bag is safer."],
      evidence: [
        { text: "You have USD 1,000 to start with.", basis: "founder", sourceRefs: [] },
        { text: "A used machine costs about USD 400.", basis: "assumption", sourceRefs: [] },
      ],
      risks: ["A repair could use the remaining budget."],
      missingInformation: ["The price of water"],
    },
  },
  {
    key: "review:operations_planner",
    status: "completed",
    output: {
      responses: [{ to: "Financial Analyst", weakestPoint: "The position assumes that water is available every day.", stance: "disagree", comment: "A machine without a confirmed water supply earns nothing. Confirm the supply before considering a purchase." }],
      changedMind: false,
      finalRecommendation: "Start with a laundry partner.",
    },
  },
  {
    key: "review:financial_analyst",
    status: "completed",
    output: {
      responses: [{ to: "Operations Planner", weakestPoint: "Three months is a date, not a sign that the business is ready.", stance: "partly", comment: "The water supply must be confirmed first. However, sales volume should determine when to buy, not a fixed date." }],
      changedMind: true,
      finalRecommendation: "Start with a partner, and buy a machine at 80 bags per month.",
    },
  },
];
export const { advisers } = buildDebate(steps);

export const conclusion = {
  recommendation: "Do not buy machines yet. Pay a laundry for each bag until you reach 80 bags per month.",
  summary: "Both advisers now agree to begin with a partner. They differ on when to buy the first machine.",
  justification: "The water supply has not been confirmed, and a machine cannot be returned. A partner costs more per bag but lets you test demand before you spend.",
  disagreements: ["The Operations Planner would review after three months. The Financial Analyst would review at 80 bags per month."],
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
