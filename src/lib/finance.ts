// All financial results come from these functions, never from the AI.
// Amounts are whole cents and quantities are whole numbers, so results are exact.

export const SCENARIOS = ["conservative", "base", "optimistic"] as const;
export type Scenario = (typeof SCENARIOS)[number];
export const SCENARIO_NAMES: Record<Scenario, string> = { conservative: "Conservative", base: "Expected", optimistic: "Optimistic" };

export const COST_TYPES = {
  startup: "One-time startup cost",
  fixed: "Fixed monthly cost",
  variable: "Cost per sale",
} as const;
export type CostType = keyof typeof COST_TYPES;

export type CostItem = {
  label: string;
  type: CostType;
  amountCents: number;
  /** "actual" means the founder really paid or was quoted this amount. */
  basis: "source" | "founder" | "assumption" | "actual";
  sourceRefs: string[];
};

export type FinanceInputs = {
  /** What one sale is, for example "bag of laundry". */
  unitName: string;
  priceCents: number;
  monthlyUnits: Record<Scenario, number>;
  costs: CostItem[];
};

export type ScenarioResult = {
  units: number;
  revenueCents: number;
  variableCents: number;
  profitCents: number;
  /** Starting costs plus the losses of the first 12 months. */
  cashNeededCents: number;
  /** Net cash flow since the start, after each of the first 12 months: income minus all costs, starting costs included. */
  netCashByMonth: number[];
  /** Months until the starting costs are earned back. null when that never happens. */
  paybackMonths: number | null;
};

const total = (costs: CostItem[], type: CostType) =>
  costs.filter((c) => c.type === type).reduce((sum, c) => sum + c.amountCents, 0);

export function calculateFinance(inputs: FinanceInputs) {
  const startupCents = total(inputs.costs, "startup");
  const fixedCents = total(inputs.costs, "fixed");
  const variablePerUnitCents = total(inputs.costs, "variable");
  const marginCents = inputs.priceCents - variablePerUnitCents;
  // With no margin, selling more never covers the fixed costs, so there is no break-even point.
  const breakEvenUnits = marginCents > 0 ? Math.ceil(fixedCents / marginCents) : null;

  const scenario = (name: Scenario): ScenarioResult => {
    const units = inputs.monthlyUnits[name];
    const profitCents = units * marginCents - fixedCents;
    return {
      units,
      revenueCents: units * inputs.priceCents,
      variableCents: units * variablePerUnitCents,
      profitCents,
      cashNeededCents: startupCents + Math.max(0, -profitCents) * 12,
      netCashByMonth: Array.from({ length: 12 }, (_, i) => profitCents * (i + 1) - startupCents),
      paybackMonths: profitCents > 0 ? Math.ceil(startupCents / profitCents) : null,
    };
  };

  return {
    startupCents,
    fixedCents,
    variablePerUnitCents,
    marginCents,
    breakEvenUnits,
    scenarios: {
      conservative: scenario("conservative"),
      base: scenario("base"),
      optimistic: scenario("optimistic"),
    },
  };
}

/**
 * The first year in two different figures that must never be mixed up:
 * - net: net cash flow, what the business itself earned minus everything it spent.
 * - balance: cash balance, the founder's starting money plus that net cash flow.
 *   null when the founder has not said how much money there is.
 * Position 0 is the opening day, position 12 the end of the first year.
 */
export function cashOutlook(finance: ReturnType<typeof calculateFinance>, startingCents: number | null) {
  const outlook = (name: Scenario) => {
    const net = [-finance.startupCents, ...finance.scenarios[name].netCashByMonth];
    return { net, balance: startingCents === null ? null : net.map((cents) => startingCents + cents) };
  };
  return { conservative: outlook("conservative"), base: outlook("base"), optimistic: outlook("optimistic") };
}

/**
 * Puts confirmed amounts into the plan. A line with the same type and name
 * replaces the estimate; anything else is added.
 */
export function applyConfirmedCosts(inputs: FinanceInputs, confirmed: CostItem[]): FinanceInputs {
  const same = (a: CostItem, b: CostItem) => a.type === b.type && normal(a.label) === normal(b.label);
  const kept = inputs.costs.filter((old) => !confirmed.some((item) => same(old, item)));
  return { ...inputs, costs: [...kept, ...confirmed] };
}
const normal = (label: string) => label.trim().toLowerCase();
