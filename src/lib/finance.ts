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

/** The three scenarios as lines of a chart: the balance when the starting money is known, otherwise the net cash flow. */
export function scenarioLines(outlook: ReturnType<typeof cashOutlook>) {
  const looks = { conservative: "dashed", base: "strong", optimistic: "thin" } as const;
  return SCENARIOS.map((s) => ({ name: SCENARIO_NAMES[s], look: looks[s], cents: outlook[s].balance ?? outlook[s].net }));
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

/** Only the values that a "what if" question changes. A cost without an amount is removed. */
export type FinanceChange = {
  priceCents: number | null;
  monthlyUnits: Record<Scenario, number> | null;
  costs: { label: string; type: CostType; amountCents: number | null }[];
};

/** The figures after a change. The change comes from an agent, so new amounts are assumptions. */
export function applyChange(inputs: FinanceInputs, change: FinanceChange): FinanceInputs {
  const isSame = (a: { type: CostType; label: string }, b: { type: CostType; label: string }) => a.type === b.type && normal(a.label) === normal(b.label);
  const kept = inputs.costs.filter((old) => !change.costs.some((c) => isSame(old, c)));
  const added = change.costs.flatMap(({ label, type, amountCents }) => (amountCents === null ? [] : [{ label, type, amountCents, basis: "assumption" as const, sourceRefs: [] }]));
  return { ...inputs, priceCents: change.priceCents ?? inputs.priceCents, monthlyUnits: change.monthlyUnits ?? inputs.monthlyUnits, costs: [...kept, ...added] };
}

/** Before and after, calculated by the same functions as the Finances page. Only lines that differ. */
export function compareFinance(before: FinanceInputs, after: FinanceInputs, money: (cents: number) => string) {
  const lines = (inputs: FinanceInputs) => {
    const result = calculateFinance(inputs);
    return new Map<string, string>([
      ["Price per sale", money(inputs.priceCents)],
      ...SCENARIOS.map((s) => [`Sales per month (${SCENARIO_NAMES[s].toLowerCase()})`, String(inputs.monthlyUnits[s])] as const),
      ...inputs.costs.map((c) => [`${c.label} (${COST_TYPES[c.type].toLowerCase()})`, money(c.amountCents)] as const),
      ["Break-even", result.breakEvenUnits === null ? "Not reached" : `${result.breakEvenUnits} sales per month`],
      ...SCENARIOS.map((s) => [`Monthly profit (${SCENARIO_NAMES[s].toLowerCase()})`, money(result.scenarios[s].profitCents)] as const),
      ["Funding required (conservative)", money(result.scenarios.conservative.cashNeededCents)],
    ]);
  };
  const [old, now] = [lines(before), lines(after)];
  // Inputs first and results last, also when a cost was added.
  const labels = [...new Set([...[...old.keys()].slice(0, 4 + before.costs.length), ...now.keys()])];
  return labels
    .map((label) => ({ label, before: old.get(label) ?? "None", after: now.get(label) ?? "Removed" }))
    .filter((row) => row.before !== row.after);
}
const normal = (label: string) => label.trim().toLowerCase();
