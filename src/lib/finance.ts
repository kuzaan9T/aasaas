// All financial results come from these functions, never from the AI.
// Amounts are whole cents and quantities are whole numbers, so results are exact.

export const SCENARIOS = ["conservative", "base", "optimistic"] as const;
export type Scenario = (typeof SCENARIOS)[number];
export const SCENARIO_NAMES: Record<Scenario, string> = { conservative: "Careful", base: "Expected", optimistic: "Good" };

export const COST_TYPES = {
  startup: "One-time, before opening",
  fixed: "Every month",
  variable: "For each sale",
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
  /** Cash position after each of the first 12 months, starting costs included. */
  cashByMonth: number[];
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
      cashByMonth: Array.from({ length: 12 }, (_, i) => profitCents * (i + 1) - startupCents),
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
 * Puts confirmed amounts into the plan. A line with the same type and name
 * replaces the estimate; anything else is added.
 */
export function applyConfirmedCosts(inputs: FinanceInputs, confirmed: CostItem[]): FinanceInputs {
  const same = (a: CostItem, b: CostItem) => a.type === b.type && normal(a.label) === normal(b.label);
  const kept = inputs.costs.filter((old) => !confirmed.some((item) => same(old, item)));
  return { ...inputs, costs: [...kept, ...confirmed] };
}
const normal = (label: string) => label.trim().toLowerCase();
