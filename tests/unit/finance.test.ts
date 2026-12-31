import { describe, expect, it } from "vitest";
import { type CostItem, type FinanceInputs, applyConfirmedCosts, calculateFinance, cashOutlook } from "@/lib/finance";

const cost = (label: string, type: CostItem["type"], amountCents: number): CostItem => ({ label, type, amountCents, basis: "assumption", sourceRefs: [] });
const laundry: FinanceInputs = {
  unitName: "bag",
  priceCents: 500,
  monthlyUnits: { conservative: 10, base: 100, optimistic: 200 },
  costs: [cost("Machines", "startup", 60_000), cost("Transport", "fixed", 10_000), cost("Partner", "variable", 200)],
};

describe("calculateFinance", () => {
  it("calculates margin, break-even and profit", () => {
    const result = calculateFinance(laundry);
    expect(result).toMatchObject({ startupCents: 60_000, fixedCents: 10_000, marginCents: 300, breakEvenUnits: 34 });
    expect(result.scenarios.base).toMatchObject({ revenueCents: 50_000, variableCents: 20_000, profitCents: 20_000, paybackMonths: 3, cashNeededCents: 60_000 });
    expect(result.scenarios.base.netCashByMonth[0]).toBe(-40_000);
    expect(result.scenarios.base.netCashByMonth[11]).toBe(180_000);
  });
  it("breaks even at the rounded-up number, not one sale earlier", () => {
    const profitAt = (units: number) => calculateFinance({ ...laundry, monthlyUnits: { conservative: 0, base: units, optimistic: units } }).scenarios.base.profitCents;
    expect(profitAt(33)).toBeLessThan(0);
    expect(profitAt(34)).toBeGreaterThanOrEqual(0);
  });
  it("adds a year of losses to the money needed", () => {
    const { conservative } = calculateFinance(laundry).scenarios;
    expect(conservative).toMatchObject({ profitCents: -7_000, cashNeededCents: 60_000 + 84_000, paybackMonths: null });
  });
  it.each([["zero", 200], ["negative", 150]])("has no break-even point with a %s margin", (_, priceCents) => {
    const result = calculateFinance({ ...laundry, priceCents });
    expect(result.breakEvenUnits).toBeNull();
    expect(result.scenarios.optimistic.paybackMonths).toBeNull();
  });
  it("handles a business without costs or sales", () => {
    const result = calculateFinance({ ...laundry, costs: [], monthlyUnits: { conservative: 0, base: 0, optimistic: 0 } });
    expect(result.breakEvenUnits).toBe(0);
    expect(result.scenarios.base).toMatchObject({ profitCents: 0, paybackMonths: null });
  });
});

describe("cashOutlook", () => {
  const finance = calculateFinance(laundry);
  it("keeps net cash flow and cash balance apart by exactly the starting money", () => {
    const outlook = cashOutlook(finance, 100_000);
    expect(outlook.base.net).toHaveLength(13);
    expect(outlook.base.net[0]).toBe(-60_000); // the starting costs are paid on the opening day
    expect(outlook.base.net[12]).toBe(180_000);
    expect(outlook.base.balance?.[12]).toBe(280_000);
    for (const { net, balance } of Object.values(outlook)) {
      expect(balance).toEqual(net.map((cents) => cents + 100_000));
    }
  });
  it("has no balance when the starting money is unknown, but does have one when it is zero", () => {
    expect(cashOutlook(finance, null).base).toMatchObject({ balance: null });
    expect(cashOutlook(finance, 0).base.balance).toEqual(cashOutlook(finance, 0).base.net);
  });
  it("shows a balance below zero when losses are larger than the starting money", () => {
    const { conservative } = cashOutlook(finance, 100_000);
    expect(conservative.net[12]).toBe(-144_000);
    expect(conservative.balance?.[12]).toBe(-44_000);
  });
});

describe("applyConfirmedCosts", () => {
  const actual: CostItem = { ...cost(" machines ", "startup", 75_050), basis: "actual" };
  it("replaces the estimate with the same name and type", () => {
    const { costs } = applyConfirmedCosts(laundry, [actual]);
    expect(costs).toHaveLength(3);
    expect(calculateFinance({ ...laundry, costs }).startupCents).toBe(75_050);
  });
  it("adds a cost with another name or type and keeps the original object unchanged", () => {
    expect(applyConfirmedCosts(laundry, [{ ...actual, type: "fixed" }]).costs).toHaveLength(4);
    expect(laundry.costs).toHaveLength(3);
  });
});
