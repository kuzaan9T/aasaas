import { describe, expect, it } from "vitest";
import type { CostItem } from "@/lib/finance";
import { formatMoney } from "@/lib/money";
import { type Simulation, describeChanges, measure, scaleSales } from "@/lib/simulation";

const cost = (label: string, type: CostItem["type"], amountCents: number): CostItem => ({ label, type, amountCents, basis: "assumption", sourceRefs: [] });
// The example of the brief: at 60 orders a month and $12 per order, the business loses $35 a month.
const laundry: Simulation = {
  figures: { unitName: "order", priceCents: 1200, monthlyUnits: { conservative: 30, base: 60, optimistic: 90 }, costs: [cost("Partner", "variable", 900), cost("Rent", "fixed", 21_500)] },
  budgetCents: 10_000,
};
const at = (priceCents: number): Simulation => ({ ...laundry, figures: { ...laundry.figures, priceCents } });
const usd = (cents: number) => formatMoney(cents, "USD").replace(/\s/g, " ");

describe("measure", () => {
  it("calculates revenue, expenses, profit, margin and break-even", () => {
    expect(measure(laundry)).toMatchObject({ revenueCents: 72_000, expensesCents: 75_500, profitCents: -3_500, marginPercent: -4.9, breakEvenUnits: 72 });
  });
  it.each([[1300, 2_500, 54], [1500, 14_500, 36]])("shows what a price of %i cents changes", (price, profitCents, breakEvenUnits) => {
    expect(measure(at(price))).toMatchObject({ profitCents, breakEvenUnits });
  });
  it("finds the month in which the money runs out", () => {
    // 100 dollars and a loss of 35 a month: 65, 30, then below zero.
    expect(measure(laundry).emptyInMonth).toBe(3);
    expect(measure(at(1300)).emptyInMonth).toBeNull();
    expect(measure({ ...laundry, figures: { ...laundry.figures, costs: [cost("Machines", "startup", 20_000)] } }).emptyInMonth).toBe(0);
  });
  it("says nothing about a margin without revenue, or a runway without starting money", () => {
    const result = measure({ figures: { ...laundry.figures, priceCents: 0 }, budgetCents: null });
    expect(result).toMatchObject({ marginPercent: null, breakEvenUnits: null, emptyInMonth: null });
  });
});

describe("scaleSales", () => {
  it("moves the careful and the good case by the same share", () => {
    expect(scaleSales({ conservative: 30, base: 60, optimistic: 90 }, 40)).toEqual({ conservative: 20, base: 40, optimistic: 60 });
  });
  it("uses one number for all when there were no sales to scale", () => {
    expect(scaleSales({ conservative: 0, base: 0, optimistic: 0 }, 25)).toEqual({ conservative: 25, base: 25, optimistic: 25 });
  });
});

describe("describeChanges", () => {
  it("is empty for the same figures", () => expect(describeChanges(laundry, laundry, usd)).toEqual([]));
  it("names every change, also when the costs stand in another order", () => {
    const after: Simulation = {
      figures: { ...at(1500).figures, costs: [cost("Rent", "fixed", 30_000), cost("Machine", "startup", 80_000)] },
      budgetCents: 20_000,
    };
    expect(describeChanges(laundry, after, usd)).toEqual([
      "price per sale from USD 12.00 to USD 15.00",
      "Rent from USD 215.00 to USD 300.00",
      "a new cost: Machine, USD 800.00",
      "no more Partner",
      "starting money from USD 100.00 to USD 200.00",
    ]);
  });
});
