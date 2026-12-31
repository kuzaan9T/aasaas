import { describe, expect, it } from "vitest";
import { type RawReport, checkReport, checkTasks, removeLabels, toFinance, verifyClaims } from "@/agents/agents";
import { describeFinance, figuresOf } from "@/agents/context";
import type { FinanceInputs } from "@/lib/finance";
import { formatMoney } from "@/lib/money";

const known = new Set(["S1"]);

describe("verifyClaims", () => {
  it("keeps real sources and turns claims with invented sources into assumptions", () => {
    const claims = [
      { basis: "source", sourceRefs: ["S1", "S9"] },
      { basis: "source", sourceRefs: ["S9"] },
      { basis: "source", sourceRefs: [] },
      { basis: "founder", sourceRefs: ["S1"] },
    ];
    expect(verifyClaims(claims, known)).toEqual([
      { basis: "source", sourceRefs: ["S1"] },
      { basis: "assumption", sourceRefs: [] },
      { basis: "assumption", sourceRefs: [] },
      { basis: "founder", sourceRefs: [] },
    ]);
  });
  it("lets advice stay advice, with the sources that led to it", () => {
    const advice = { text: "Visit five laundries.", basis: "recommendation", sourceRefs: ["S1", "S9"] };
    expect(verifyClaims([advice], known)).toEqual([{ ...advice, sourceRefs: ["S1"] }]);
  });
  it("accepts a calculated result only when the application calculated it", () => {
    const finance: FinanceInputs = {
      unitName: "order of up to 5 kg", priceCents: 1250, monthlyUnits: { conservative: 25, base: 50, optimistic: 80 },
      costs: [["fixed", 4500], ["variable", 1170]].map(([type, amountCents]) => ({ label: "Cost", type, amountCents, basis: "assumption", sourceRefs: [] }) as FinanceInputs["costs"][number]),
    };
    const figures = figuresOf(finance, describeFinance(finance, (cents) => formatMoney(cents, "USD")));
    const basisOf = (text: string, given: typeof figures | null = figures) => verifyClaims([{ text, basis: "calculated", sourceRefs: [] }], known, given)[0]?.basis;
    expect(basisOf("Each order leaves $0.80, so you break even at 57 orders a month.")).toBe("calculated");
    expect(basisOf("At 80 orders the profit is $19.")).toBe("calculated");
    expect(basisOf("You break even at 65 orders a month.")).toBe("assumption"); // not the calculated number
    expect(basisOf("An order of up to 5 kg costs $12.50.")).toBe("assumption"); // an input, not a result
    expect(basisOf("You will make a good profit.")).toBe("assumption");
    expect(basisOf("You break even at 57 orders.", null)).toBe("assumption");
  });
});

it("removes source labels from texts but keeps the lists of sources", () => {
  const claim = { text: "Likenew has a locker (S23, S24). UClean washes [S3]. Size (S) fits.", sourceRefs: ["S23", "S24"] };
  expect(removeLabels({ claims: [claim], count: 2 })).toEqual({
    claims: [{ text: "Likenew has a locker. UClean washes. Size (S) fits.", sourceRefs: ["S23", "S24"] }],
    count: 2,
  });
});

it("stores amounts as whole cents", () => {
  const finance = toFinance(
    { unitName: "bag", price: 19.99, monthlyUnits: { conservative: 1.4, base: 2, optimistic: 3 }, costs: [{ label: "Soap", type: "variable", amount: 0.29, basis: "source", sourceRefs: ["S9"] }] },
    known,
  );
  expect(finance).toMatchObject({ priceCents: 1999, monthlyUnits: { conservative: 1 }, costs: [{ amountCents: 29, basis: "assumption" }] });
});

it("refuses placeholder figures", () => {
  const report = (price: number, base: number, amounts: number[]): RawReport => ({
    summary: "", sections: {}, missingInformation: [], changes: [],
    finance: {
      unitName: "bag", price, monthlyUnits: { conservative: 0, base, optimistic: base },
      costs: amounts.map((amount, i) => ({ label: "Cost", type: i === 0 ? "fixed" : "variable", amount, basis: "assumption", sourceRefs: [] })),
    },
  });
  expect(checkReport(report(5, 40, [90, 2]))).toEqual([]);
  expect(checkReport(report(1, 0, []))).toHaveLength(3);
});

it("refuses tasks that depend on themselves or on later tasks", () => {
  const task = (dependsOn: number[]) => ({ title: "", description: "", priority: "low" as const, milestone: "", dependsOn });
  expect(checkTasks([task([]), task([0])])).toEqual([]);
  expect(checkTasks([task([0])])).toHaveLength(1);
  expect(checkTasks([task([1]), task([])])).toHaveLength(1);
});
