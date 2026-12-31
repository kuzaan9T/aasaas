"use client";

import { useState } from "react";
import { BreakEven } from "@/components/break-even";
import { CashChart } from "@/components/cash-chart";
import { BasisLabel, type SourceLinks } from "@/components/claims";
import { Disclosure } from "@/components/disclosure";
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
  const [changed, setChanged] = useState(false);
  const { busy, error, run } = useAction();
  // Figures approved in a conversation or an update appear here at once, unless the founder is editing.
  const version = JSON.stringify(initial);
  const [shown, setShown] = useState(version);
  if (version !== shown) {
    setShown(version);
    if (!changed) setForm(initial);
  }
  const update = (change: Partial<FinanceForm>) => {
    setSaved(false);
    setChanged(true);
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
  // In the table the currency stands once above the columns, so four columns fit on a phone.
  const plain = (cents: number) => money(cents).replace(/[A-Z]{3}\s/, "");
  const lines = Object.fromEntries(SCENARIOS.map((s) => [s, outlook[s].balance ?? outlook[s].net])) as Record<Scenario, number[]>;
  const totals = { startup: result.startupCents, fixed: result.fixedCents, variable: result.variablePerUnitCents };

  return (
    <div className="space-y-16">
      {inputs.priceCents > 0 && (
        <section aria-label="Results" className="space-y-12">
          <BreakEven finance={result} money={money} />

          <div>
            <h2 className="text-xl font-semibold">Margin per sale</h2>
            <p className="mt-2 text-lg" role="status">
              {result.breakEvenUnits === null
                ? "The business cannot break even at this price because it does not cover the cost of each sale."
                : `Each sale contributes ${money(result.marginCents)} after its direct costs.`}
            </p>
            {result.marginCents > 0 && <SaleBar price={inputs.priceCents} costs={result.variablePerUnitCents} money={money} />}
          </div>

          <div>
            <h2 className="mb-1 text-xl font-semibold">Monthly scenarios</h2>
            <p className="text-muted-foreground">Estimates based on your figures, before tax. Actual results may differ.</p>
            <div className="mt-5 grid gap-x-8 gap-y-6 md:grid-cols-3">
              {SCENARIOS.map((s) => {
                const { units, profitCents, paybackMonths, cashNeededCents } = result.scenarios[s];
                return (
                  <div key={s} className={`border-t-4 pt-4 ${s === "base" ? "border-primary" : "border-secondary"}`}>
                    <h3 className="font-semibold">{SCENARIO_NAMES[s]} <span className="font-normal text-muted-foreground">{units} sales</span></h3>
                    <p className={`mt-1 text-2xl font-semibold tracking-tight ${profitCents < 0 ? "text-destructive" : ""}`}>{money(profitCents)}</p>
                    <p className="text-sm text-muted-foreground">{profitCents < 0 ? "monthly loss" : "monthly profit"}</p>
                    <dl className="mt-3 space-y-1 text-sm">
                      <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Payback period</dt><dd className="font-medium">{payback(paybackMonths)}</dd></div>
                      <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Funding required</dt><dd className="font-medium whitespace-nowrap">{money(cashNeededCents)}</dd></div>
                    </dl>
                  </div>
                );
              })}
            </div>
            {budgetCents !== null && (
              <p className="mt-4 text-lg font-medium">
                {result.scenarios.conservative.cashNeededCents <= budgetCents
                  ? `Your startup budget of ${money(budgetCents)} covers the funding required in the conservative scenario.`
                  : `The conservative scenario requires ${money(result.scenarios.conservative.cashNeededCents - budgetCents)} more than your startup budget of ${money(budgetCents)}.`}
              </p>
            )}
          </div>

          <div>
            <h2 className="mb-4 text-xl font-semibold">First-year projection</h2>
            <CashChart label={budgetCents === null ? "Net cash flow" : "Cash balance"} currency={currency} lines={lines} />
          </div>

          <Disclosure summary="View all figures" className="border-y py-2">
            <div className="overflow-x-auto pb-3">
          <table className="w-full text-xs sm:text-sm">
            <caption className="px-2 py-3 text-left text-sm text-muted-foreground sm:px-3">All amounts in {currency}</caption>
            <thead>
              <tr className="border-b text-left">
                <th className="px-2 py-3 sm:px-3 font-medium">Monthly</th>
                {SCENARIOS.map((s) => <th key={s} className="px-2 py-3 sm:px-3 text-right font-medium">{SCENARIO_NAMES[s]}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y">
              <Row label="Sales" values={SCENARIOS.map((s) => String(result.scenarios[s].units))} />
              <Row label="Revenue" values={SCENARIOS.map((s) => plain(result.scenarios[s].revenueCents))} />
              <Row label="Variable costs" values={SCENARIOS.map((s) => plain(result.scenarios[s].variableCents))} />
              <Row label="Fixed costs" values={SCENARIOS.map(() => plain(result.fixedCents))} />
              <Row label="Profit before tax" strong values={SCENARIOS.map((s) => plain(result.scenarios[s].profitCents))} />
            </tbody>
            <tbody className="divide-y border-t-2 border-input">
              <tr className="text-left">
                <th scope="rowgroup" colSpan={4} className="px-2 py-3 sm:px-3 pt-6 font-medium">First year</th>
              </tr>
              <Row label="Net cash flow after 6 months" hint="Revenue minus all costs, including startup costs" values={SCENARIOS.map((s) => plain(outlook[s].net[6] ?? 0))} />
              <Row label="Net cash flow after 12 months" values={SCENARIOS.map((s) => plain(outlook[s].net[12] ?? 0))} />
              {budgetCents !== null && (
                <>
                  <Row label="Startup budget" values={SCENARIOS.map(() => plain(budgetCents))} />
                  <Row label="Cash balance after 12 months" hint="Startup budget plus net cash flow" strong values={SCENARIOS.map((s) => plain(outlook[s].balance?.[12] ?? 0))} />
                </>
              )}
              <Row label="Payback period" values={SCENARIOS.map((s) => payback(result.scenarios[s].paybackMonths))} />
              <Row label="Funding required in the first year" values={SCENARIOS.map((s) => plain(result.scenarios[s].cashNeededCents))} />
            </tbody>
          </table>
            </div>
          </Disclosure>
        </section>
      )}

      <form
        className="space-y-6"
        onSubmit={async (event) => {
          event.preventDefault();
          const done = await run("PUT", `/api/v1/workspaces/${workspaceId}/finance`, form);
          setSaved(done);
          if (done) setChanged(false);
        }}
      >
        <div className="border-t-2 border-foreground/80 pt-5">
          <h2 className="text-2xl font-semibold tracking-tight">Your figures</h2>
          <p className="mt-1 text-muted-foreground">Edit any value. The results above update automatically.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="unitName" label="Product or service sold"><Input value={form.unitName} onChange={(e) => update({ unitName: e.target.value })} required /></Field>
          <Field id="price" label={`Price per sale (${currency})`}><Input inputMode="decimal" value={form.price} onChange={(e) => update({ price: e.target.value })} required /></Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {SCENARIOS.map((s) => (
            <Field key={s} id={`units-${s}`} label={`Sales per month: ${SCENARIO_NAMES[s].toLowerCase()}`}>
              <Input inputMode="numeric" value={form.monthlyUnits[s]} onChange={(e) => update({ monthlyUnits: { ...form.monthlyUnits, [s]: e.target.value } })} required />
            </Field>
          ))}
        </div>
        {(Object.keys(COST_TYPES) as CostType[]).map((type) => (
          <section key={type} className="pt-4">
            <div className="flex items-baseline justify-between gap-4 border-b border-input pb-2">
              <h3 className="text-lg font-semibold">{GROUPS[type]}</h3>
              <p className="font-semibold whitespace-nowrap">{money(totals[type])}</p>
            </div>
            <ul className="divide-y">
              {form.costs.map((cost, i) => cost.type === type && (
                <li key={i} className="py-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_7rem_2.5rem] gap-2 sm:grid-cols-[minmax(0,1fr)_14rem_8rem_2.5rem] sm:gap-3">
                    <Input className="col-span-3 sm:col-span-1" aria-label={`Cost ${i + 1} name`} value={cost.label} onChange={(e) => updateCost(i, { label: e.target.value, basis: cost.basis, sourceRefs: cost.sourceRefs })} />
                    <Select id={`cost-type-${i}`} aria-label={`Cost ${i + 1} type`} value={cost.type} onChange={(e) => {
                      updateCost(i, { type: e.target.value as CostType, basis: cost.basis, sourceRefs: cost.sourceRefs });
                      // The row moves to another group. Keyboard users stay on it.
                      requestAnimationFrame(() => document.getElementById(`cost-type-${i}`)?.focus());
                    }}>
                      {Object.entries(COST_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </Select>
                    <Input className="text-right" aria-label={`Cost ${i + 1} amount`} inputMode="decimal" value={cost.amount} onChange={(e) => updateCost(i, { amount: e.target.value })} />
                    <button type="button" aria-label={`Remove ${cost.label || `cost ${i + 1}`}`} onClick={() => update({ costs: form.costs.filter((_, at) => at !== i) })} className="grid size-10 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-destructive/8 hover:text-destructive">
                      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current stroke-2" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
                    </button>
                  </div>
                  <BasisLabel basis={cost.basis} founderText="Your estimate" sourceRefs={cost.sourceRefs} sources={sources} />
                </li>
              ))}
            </ul>
            <button type="button" aria-label={`Add a cost: ${GROUPS[type].toLowerCase()}`} onClick={() => update({ costs: [...form.costs, { label: "", type, amount: "", basis: "founder", sourceRefs: [] }] })} className="cursor-pointer py-2 font-medium text-primary underline-offset-4 hover:underline">
              + Add a cost
            </button>
          </section>
        ))}
        {error && <Notice>{error}</Notice>}
        {saved && <Notice tone="success">Your figures have been saved.</Notice>}
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" size="lg" disabled={busy}>{busy ? "Saving…" : "Save figures"}</Button>
          {changed && !busy && <p className="text-sm text-muted-foreground">You have unsaved changes.</p>}
        </div>
      </form>
    </div>
  );
}

const GROUPS: Record<CostType, string> = { startup: "Startup costs", fixed: "Fixed monthly costs", variable: "Costs per sale" };

const payback = (months: number | null) => (months === null ? "Not reached" : `${months} ${months === 1 ? "month" : "months"}`);

/** Where the price of one sale goes. */
function SaleBar({ price, costs, money }: { price: number; costs: number; money: (cents: number) => string }) {
  return (
    <div className="mt-4">
      <div aria-hidden="true" className="flex h-9 gap-0.5 overflow-hidden rounded-md">
        {costs > 0 && <span style={{ width: `${(costs / price) * 100}%` }} className="bg-brand" />}
        <span className="flex-1 bg-primary" />
      </div>
      <dl className="mt-3 flex flex-wrap justify-between gap-x-8 gap-y-2 text-sm">
        <div><dt className="flex items-center gap-2 text-muted-foreground"><span aria-hidden="true" className="size-3 rounded-sm bg-brand" />Direct costs</dt><dd className="text-base font-semibold">{money(costs)}</dd></div>
        <div className="sm:text-right"><dt className="flex items-center gap-2 text-muted-foreground"><span aria-hidden="true" className="size-3 rounded-sm bg-primary" />Remaining for fixed costs and profit</dt><dd className="text-base font-semibold">{money(price - costs)}</dd></div>
      </dl>
    </div>
  );
}

const wholeNumber = (text: string) => (/^\d{1,7}$/.test(text.trim()) ? Number(text) : 0);

function Row({ label, hint, values, strong }: { label: string; hint?: string; values: string[]; strong?: boolean }) {
  return (
    <tr className={strong ? "font-semibold" : "font-normal"}>
      <th scope="row" className="px-2 py-3 text-left sm:px-3 [font-weight:inherit]">
        {label}
        {hint && <span className="block text-xs font-normal text-muted-foreground">{hint}</span>}
      </th>
      {values.map((value, i) => <td key={i} className={`px-2 py-3 text-right sm:px-3 whitespace-nowrap ${value.startsWith("-") ? "text-destructive" : ""}`}>{value}</td>)}
    </tr>
  );
}
