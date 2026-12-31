"use client";

import { useState } from "react";
import { BasisLabel, type SourceLinks } from "@/components/claims";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "@/components/use-action";
import { COST_TYPES, type CostItem, type CostType, SCENARIOS, SCENARIO_NAMES, type Scenario, calculateFinance, cashOutlook } from "@/lib/finance";
import { formatMoney, parseMoney } from "@/lib/money";

type CostRow = { label: string; type: CostType; amount: string; basis: CostItem["basis"]; sourceRefs: string[] };
export type FinanceForm = { unitName: string; price: string; monthlyUnits: Record<Scenario, string>; costs: CostRow[] };

type Props = { workspaceId: string; currency: string; budgetCents: number | null; initial: FinanceForm; sources: SourceLinks };

/** Results change while typing. The same functions are used here and by the agents. */
export function FinanceEditor({ workspaceId, currency, budgetCents, initial, sources }: Props) {
  const [form, setForm] = useState(initial);
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  const update = (change: Partial<FinanceForm>) => {
    setSaved(false);
    setForm((current) => ({ ...current, ...change }));
  };
  // A changed amount is now the founder's estimate, no longer the AI's or a source's.
  const updateCost = (index: number, change: Partial<CostRow>) =>
    update({ costs: form.costs.map((c, i) => (i === index ? { ...c, basis: "founder", sourceRefs: [], ...change } : c)) });

  const inputs = {
    unitName: form.unitName,
    priceCents: parseMoney(form.price) ?? 0,
    monthlyUnits: {
      conservative: wholeNumber(form.monthlyUnits.conservative),
      base: wholeNumber(form.monthlyUnits.base),
      optimistic: wholeNumber(form.monthlyUnits.optimistic),
    },
    costs: form.costs.map(({ amount, ...c }) => ({ ...c, amountCents: parseMoney(amount) ?? 0 })),
  };
  const result = calculateFinance(inputs);
  const outlook = cashOutlook(result, budgetCents);
  const money = (cents: number) => formatMoney(cents, currency);

  return (
    <div className="space-y-10">
      <section aria-label="Results">
        <h2 className="text-lg font-semibold">What these figures lead to</h2>
        <p className="mt-1 text-sm text-muted-foreground">Estimates calculated from your figures, before tax. They are not a promise.</p>
        <p className="mt-4 text-lg" role="status">
          {result.breakEvenUnits === null
            ? "At this price you never break even: each sale earns nothing after its own costs."
            : `You break even at ${result.breakEvenUnits} sales a month. Each sale leaves ${money(result.marginCents)} after its own costs.`}
        </p>
        <div className="mt-4 overflow-x-auto rounded-md border bg-card">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="p-3 font-medium">Each month</th>
                {SCENARIOS.map((s) => <th key={s} className="p-3 text-right font-medium">{SCENARIO_NAMES[s]}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y">
              <Row label="Sales" values={SCENARIOS.map((s) => String(result.scenarios[s].units))} />
              <Row label="Income" values={SCENARIOS.map((s) => money(result.scenarios[s].revenueCents))} />
              <Row label="Costs of the sales" values={SCENARIOS.map((s) => money(result.scenarios[s].variableCents))} />
              <Row label="Fixed costs" values={SCENARIOS.map(() => money(result.fixedCents))} />
              <Row label="Profit" strong values={SCENARIOS.map((s) => money(result.scenarios[s].profitCents))} />
            </tbody>
            <tbody className="divide-y border-t-2 border-input">
              <tr className="text-left">
                <th scope="rowgroup" colSpan={4} className="p-3 pt-5 font-medium">In the first year</th>
              </tr>
              <Row label="Net cash flow after 6 months" hint="Income minus all costs, starting costs included" values={SCENARIOS.map((s) => money(outlook[s].net[6] ?? 0))} />
              <Row label="Net cash flow after 12 months" values={SCENARIOS.map((s) => money(outlook[s].net[12] ?? 0))} />
              {budgetCents !== null && (
                <>
                  <Row label="Your starting money" values={SCENARIOS.map(() => money(budgetCents))} />
                  <Row label="Cash balance after 12 months" hint="Starting money plus net cash flow" strong values={SCENARIOS.map((s) => money(outlook[s].balance?.[12] ?? 0))} />
                </>
              )}
              <Row label="Starting costs earned back" values={SCENARIOS.map((s) => {
                const months = result.scenarios[s].paybackMonths;
                return months === null ? "Never" : `${months} months`;
              })} />
              <Row label="Money needed in the first year" values={SCENARIOS.map((s) => money(result.scenarios[s].cashNeededCents))} />
            </tbody>
          </table>
        </div>
        {budgetCents !== null && (
          <p className="mt-3">
            {result.scenarios.conservative.cashNeededCents <= budgetCents
              ? `Your ${money(budgetCents)} covers the money needed even in the careful case.`
              : `In the careful case you need ${money(result.scenarios.conservative.cashNeededCents - budgetCents)} more than your ${money(budgetCents)}.`}
          </p>
        )}
      </section>

      <form
        className="space-y-6"
        onSubmit={async (event) => {
          event.preventDefault();
          setSaved(await run("PUT", `/api/v1/workspaces/${workspaceId}/finance`, form));
        }}
      >
        <h2 className="text-lg font-semibold">Your figures</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="unitName" label="What is one sale?"><Input value={form.unitName} onChange={(e) => update({ unitName: e.target.value })} required /></Field>
          <Field id="price" label={`Price of one sale (${currency})`}><Input inputMode="decimal" value={form.price} onChange={(e) => update({ price: e.target.value })} required /></Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {SCENARIOS.map((s) => (
            <Field key={s} id={`units-${s}`} label={`Sales a month: ${SCENARIO_NAMES[s].toLowerCase()}`}>
              <Input inputMode="numeric" value={form.monthlyUnits[s]} onChange={(e) => update({ monthlyUnits: { ...form.monthlyUnits, [s]: e.target.value } })} required />
            </Field>
          ))}
        </div>
        <h3 className="font-semibold">Costs</h3>
        <ul className="space-y-4">
          {form.costs.map((cost, i) => (
            <li key={i} className="border-t pt-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_14rem_8rem_auto]">
                <Input aria-label={`Cost ${i + 1} name`} value={cost.label} onChange={(e) => updateCost(i, { label: e.target.value, basis: cost.basis, sourceRefs: cost.sourceRefs })} />
                <Select aria-label={`Cost ${i + 1} type`} value={cost.type} onChange={(e) => updateCost(i, { type: e.target.value as CostType, basis: cost.basis, sourceRefs: cost.sourceRefs })}>
                  {Object.entries(COST_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
                <Input aria-label={`Cost ${i + 1} amount`} inputMode="decimal" value={cost.amount} onChange={(e) => updateCost(i, { amount: e.target.value })} />
                <Button type="button" variant="outline" aria-label={`Remove ${cost.label || `cost ${i + 1}`}`} onClick={() => update({ costs: form.costs.filter((_, at) => at !== i) })}>Remove</Button>
              </div>
              <BasisLabel basis={cost.basis} founderText="Your estimate" sourceRefs={cost.sourceRefs} sources={sources} />
            </li>
          ))}
        </ul>
        <Button type="button" variant="outline" onClick={() => update({ costs: [...form.costs, { label: "", type: "fixed", amount: "", basis: "founder", sourceRefs: [] }] })}>Add a cost</Button>
        {error && <Notice>{error}</Notice>}
        {saved && <Notice tone="success">Your figures were saved.</Notice>}
        <div><Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save figures"}</Button></div>
      </form>
    </div>
  );
}

const wholeNumber = (text: string) => (/^\d{1,7}$/.test(text.trim()) ? Number(text) : 0);

function Row({ label, hint, values, strong }: { label: string; hint?: string; values: string[]; strong?: boolean }) {
  return (
    <tr className={strong ? "font-semibold" : "font-normal"}>
      <th scope="row" className="p-3 text-left [font-weight:inherit]">
        {label}
        {hint && <span className="block text-xs font-normal text-muted-foreground">{hint}</span>}
      </th>
      {values.map((value, i) => <td key={i} className={`p-3 text-right whitespace-nowrap ${value.includes("-") ? "text-destructive" : ""}`}>{value}</td>)}
    </tr>
  );
}
