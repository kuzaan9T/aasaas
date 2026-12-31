import { type CostItem, type FinanceInputs, calculateFinance, cashOutlook } from "./finance";

// A simulation is a second set of figures beside the real ones. It uses the same calculation,
// needs no AI, and changes nothing until the founder applies it.

export type Simulation = { figures: FinanceInputs; budgetCents: number | null };
export const MAX_SCENARIOS = 3;

/** The results that a founder compares, for the expected number of sales. */
export function measure({ figures, budgetCents }: Simulation) {
  const finance = calculateFinance(figures);
  const { revenueCents, variableCents, profitCents } = finance.scenarios.base;
  const { net, balance } = cashOutlook(finance, budgetCents).base;
  const empty = balance?.findIndex((cents) => cents < 0) ?? -1;
  return {
    revenueCents,
    expensesCents: variableCents + finance.fixedCents,
    profitCents,
    /** Profit as a share of the revenue, in percent with one decimal. null without revenue. */
    marginPercent: revenueCents > 0 ? Math.round((profitCents / revenueCents) * 1000) / 10 : null,
    breakEvenUnits: finance.breakEvenUnits,
    /** The cash balance over the first year, or the net cash flow when the starting money is unknown. */
    cashByMonth: balance ?? net,
    /** The month in which the money runs out. 0 means that it does not even cover the start. null: not in the first year. */
    emptyInMonth: empty >= 0 ? empty : null,
  };
}

/** Another number of expected sales moves the careful and the good case by the same share. */
export function scaleSales(units: FinanceInputs["monthlyUnits"], base: number): FinanceInputs["monthlyUnits"] {
  const scale = (value: number) => (units.base > 0 ? Math.round((value * base) / units.base) : base);
  return { conservative: scale(units.conservative), base, optimistic: scale(units.optimistic) };
}

/** For every simulated cost, the current cost it belongs to. undefined: it is new. */
export function matchCosts(before: CostItem[], after: CostItem[]): (CostItem | undefined)[] {
  const left = [...before];
  return after.map((cost) => {
    const at = left.findIndex((c) => c.label === cost.label && c.type === cost.type);
    return at < 0 ? undefined : left.splice(at, 1)[0];
  });
}

/** What differs from the current figures, in words. */
export function describeChanges(before: Simulation, after: Simulation, money: (cents: number) => string): string[] {
  const from = (label: string, a: number | null, b: number | null, show: (n: number) => string) =>
    a === b || b === null ? [] : [a === null ? `${label} of ${show(b)}` : `${label} from ${show(a)} to ${show(b)}`];
  const matches = matchCosts(before.figures.costs, after.figures.costs);
  return [
    ...from("price per sale", before.figures.priceCents, after.figures.priceCents, money),
    ...from("sales per month", before.figures.monthlyUnits.base, after.figures.monthlyUnits.base, String),
    ...after.figures.costs.flatMap((cost, i) => {
      const old = matches[i];
      return old ? from(cost.label, old.amountCents, cost.amountCents, money) : [`a new cost: ${cost.label}, ${money(cost.amountCents)}`];
    }),
    ...before.figures.costs.filter((cost) => !matches.includes(cost)).map((cost) => `no more ${cost.label}`),
    ...from("starting money", before.budgetCents, after.budgetCents, money),
  ];
}

export const breakEvenText = (units: number | null) => (units === null ? "Not reached" : `${units} sales`);
