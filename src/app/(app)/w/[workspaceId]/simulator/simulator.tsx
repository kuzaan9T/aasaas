"use client";

import Link from "next/link";
import { useState } from "react";
import { CashChart } from "@/components/cash-chart";
import { ConfirmDeleteItem } from "@/components/confirm-delete-item";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Select } from "@/components/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "@/components/use-action";
import { COST_TYPES, type CostItem, type CostType, type FinanceInputs } from "@/lib/finance";
import { formatMoney, moneyToInput, parseMoney } from "@/lib/money";
import { type Simulation, breakEvenText, describeChanges, matchCosts, measure, scaleSales } from "@/lib/simulation";

type Row = Omit<CostItem, "amountCents"> & { amount: string };
/** What the founder types. `units` are the three scenarios that another number of sales is scaled from. */
type Form = { unitName: string; price: string; sales: string; units: FinanceInputs["monthlyUnits"]; costs: Row[]; budget: string };
type Saved = Simulation & { id: string; name: string; date: string };
type Props = { workspaceId: string; currency: string; basedOn: string; current: Simulation; scenarios: Saved[] };

const toForm = ({ figures, budgetCents }: Simulation): Form => ({
  unitName: figures.unitName,
  price: moneyToInput(figures.priceCents),
  sales: String(figures.monthlyUnits.base),
  units: figures.monthlyUnits,
  costs: figures.costs.map(({ amountCents, ...cost }) => ({ ...cost, amount: moneyToInput(amountCents) })),
  budget: budgetCents === null ? "" : moneyToInput(budgetCents),
});
const wholeNumber = (text: string) => (/^\d{1,6}$/.test(text.trim()) ? Number(text) : null);
const toSimulation = (form: Form): Simulation => ({
  figures: {
    unitName: form.unitName,
    priceCents: parseMoney(form.price) ?? 0,
    monthlyUnits: scaleSales(form.units, wholeNumber(form.sales) ?? 0),
    costs: form.costs.map(({ amount, ...cost }) => ({ ...cost, amountCents: parseMoney(amount) ?? 0 })),
  },
  budgetCents: form.budget.trim() === "" ? null : (parseMoney(form.budget) ?? 0),
});

export function Simulator({ workspaceId, currency, basedOn, current, scenarios }: Props) {
  const [form, setForm] = useState(() => toForm(current));
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string>();
  const { busy, error, run } = useAction();
  const base = `/w/${workspaceId}`;
  const api = `/api/v1/workspaces/${workspaceId}`;
  const money = (cents: number) => formatMoney(cents, currency);

  const simulated = toSimulation(form);
  const changes = describeChanges(current, simulated, money);
  const matches = matchCosts(current.figures.costs, simulated.figures.costs);
  const [before, after] = [measure(current), measure(simulated)];
  const valid = parseMoney(form.price) !== null && wholeNumber(form.sales) !== null && (form.budget.trim() === "" || parseMoney(form.budget) !== null) && form.costs.every((c) => c.label.trim().length > 1 && parseMoney(c.amount) !== null);
  const changed = changes.length > 0;
  const sameDemand = simulated.figures.priceCents !== current.figures.priceCents && simulated.figures.monthlyUnits.base === current.figures.monthlyUnits.base;

  const update = (change: Partial<Form>) => {
    setMessage(undefined);
    setForm((old) => ({ ...old, ...change }));
  };
  // An amount the founder moves is an estimate, no longer a quotation or the AI's figure.
  const updateCost = (at: number, change: Partial<Row>) => update({ costs: form.costs.map((c, i) => (i === at ? { ...c, basis: "founder", sourceRefs: [], ...change } : c)) });
  const values = { unitName: form.unitName, price: form.price, monthlyUnits: simulated.figures.monthlyUnits, costs: form.costs };

  const result = `the calculated monthly profit goes from ${money(before.profitCents)} to ${money(after.profitCents)}, and break-even from ${breakEvenText(before.breakEvenUnits)} to ${breakEvenText(after.breakEvenUnits)}`;
  const inWords = changes.slice(0, 3).join(", ") + (changes.length > 3 ? ` and ${changes.length - 3} more changes` : "");
  const link = (path: string, question: string) => `${base}${path}${encodeURIComponent(question.slice(0, 490))}`;

  const rows: [string, string, string][] = [
    ["Revenue per month", money(before.revenueCents), money(after.revenueCents)],
    ["Expenses per month", money(before.expensesCents), money(after.expensesCents)],
    ["Profit per month", money(before.profitCents), money(after.profitCents)],
    ["Profit margin", percent(before.marginPercent), percent(after.marginPercent)],
    ["Break-even", breakEvenText(before.breakEvenUnits), breakEvenText(after.breakEvenUnits)],
    [simulated.budgetCents === null ? "Net cash flow after 12 months" : "Cash after 12 months", money(before.cashByMonth[12] ?? 0), money(after.cashByMonth[12] ?? 0)],
    ...(current.budgetCents !== null || simulated.budgetCents !== null ? [["Money runs out", runway(current, before.emptyInMonth), runway(simulated, after.emptyInMonth)] as [string, string, string]] : []),
  ];

  return (
    <div className="grid gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* On a phone the two most important results stay in view while a slider moves. */}
      <p aria-hidden="true" className="sticky top-13 z-10 -mx-4 flex justify-between gap-4 border-b bg-background px-4 py-3 text-sm sm:-mx-6 sm:px-6 lg:hidden">
        <span>Profit <b className={after.profitCents < 0 ? "text-destructive" : ""}>{money(after.profitCents)}</b></span>
        <span>Break-even <b>{breakEvenText(after.breakEvenUnits)}</b></span>
      </p>

      <section aria-label="Values to try" className="space-y-8">
        <div className="space-y-6">
          <Slider id="price" label={`Price per ${form.unitName}`} value={form.price} start={current.figures.priceCents} money onChange={(price) => update({ price })} />
          <Slider id="sales" label="Expected sales per month" value={form.sales} start={current.figures.monthlyUnits.base} onChange={(sales) => update({ sales })} />
          <Slider id="budget" label="Starting money" value={form.budget} start={current.budgetCents ?? 0} money optional onChange={(budget) => update({ budget })} />
        </div>
        {(Object.keys(COST_TYPES) as CostType[]).map((type) => form.costs.some((c) => c.type === type) && (
          <div key={type}>
            <h3 className="mb-4 border-b border-input pb-2 text-lg font-semibold">{GROUPS[type]}</h3>
            <div className="space-y-6">
              {form.costs.map((cost, i) => cost.type === type && (
                <div key={i}>
                  <Slider id={`cost-${i}`} label={cost.label} value={cost.amount} start={matches[i]?.amountCents ?? 0} money onChange={(amount) => updateCost(i, { amount })} />
                  {!matches[i] && (
                    <button type="button" onClick={() => update({ costs: form.costs.filter((_, at) => at !== i) })} className="mt-1 cursor-pointer text-sm text-primary underline">Remove {cost.label}</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
        <NewCost onAdd={(label, type) => update({ costs: [...form.costs, { label, type, amount: "0.00", basis: "founder", sourceRefs: [] }] })} />
      </section>

      <section aria-label="Results" className="space-y-8 xl:sticky xl:top-8 xl:self-start">
        <div>
          <h3 className="text-xl font-semibold">Comparison</h3>
          <table className="mt-3 w-full text-sm">
            <thead><tr className="border-b text-left text-muted-foreground"><th className="py-2 pr-2 font-medium">Expected scenario</th><th className="py-2 pr-2 text-right font-medium">Now</th><th className="py-2 text-right font-medium">Simulated</th></tr></thead>
            <tbody className="divide-y">
              {rows.map(([label, now, then]) => (
                <tr key={label}>
                  <th scope="row" className="py-2.5 pr-2 text-left font-normal">{label}</th>
                  <td className="py-2.5 pr-2 text-right text-muted-foreground">{now}</td>
                  <td className={`py-2.5 text-right ${now === then ? "" : "font-semibold"} ${then.startsWith("-") ? "text-destructive" : ""}`}>{then}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {sameDemand && <p className="mt-3 border-l-4 border-brand pl-3 text-sm">This assumes that you sell the same number at the new price. That is an assumption, so test it with customers.</p>}
          <p className="mt-3 text-sm text-muted-foreground">Estimates before tax. Another number of expected sales also moves the conservative and the optimistic scenario by the same share.</p>
        </div>
        <CashChart
          label={simulated.budgetCents === null ? "Net cash flow" : "Cash balance"}
          currency={currency}
          lines={[{ name: "Now", look: "dashed", cents: before.cashByMonth }, { name: "Simulated", look: "strong", cents: after.cashByMonth }]}
        />
        <div className="space-y-4 border-t pt-6">
          {!valid && <Notice>Enter a valid number in every field.</Notice>}
          {error && <Notice>{error}</Notice>}
          {message && <Notice tone="success">{message}</Notice>}
          <div className="flex flex-wrap gap-3">
            <Button disabled={busy || !changed || !valid} onClick={() => run("PUT", `${api}/finance`, { ...values, applied: { basedOn, budget: form.budget, budgetBefore: toForm(current).budget } }, () => `${base}/finances`)}>Apply to my business</Button>
            <Button variant="outline" disabled={!changed} onClick={() => update(toForm(current))}>Reset</Button>
          </div>
          {changed && valid && (
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
              <Link className="text-primary underline" href={link("/conversations/new?agent=financial_analyst&question=", `What if I change this: ${inWords}? In the simulator, ${result}. What should I check first?`)}>Ask the Financial Analyst</Link>
              <Link className="text-primary underline" href={link("/boardroom?question=", `Should I change this: ${inWords}? In the simulator, ${result}.`)}>Discuss in Boardroom</Link>
            </div>
          )}
          <p className="text-sm text-muted-foreground">Applying replaces your current figures. Your approved plan stays as it is.</p>
        </div>
        <div className="border-t pt-6">
          <h3 className="text-lg font-semibold">Saved scenarios</h3>
          <form
            className="mt-3 flex items-end gap-3"
            onSubmit={async (event) => {
              event.preventDefault();
              if (await run("POST", `${api}/scenarios`, { ...values, name, budget: form.budget })) {
                setMessage(`“${name.trim()}” has been saved.`);
                setName("");
              }
            }}
          >
            <div className="min-w-0 flex-1"><Field id="scenario-name" label="Name of this scenario"><Input value={name} maxLength={60} required onChange={(event) => setName(event.target.value)} /></Field></div>
            <Button type="submit" variant="outline" disabled={busy || !valid}>Save</Button>
          </form>
          {scenarios.length > 0 && (
            <ul className="mt-4 divide-y border-y">
              {scenarios.map((s) => {
                const { profitCents, breakEvenUnits } = measure(s);
                return (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-medium break-words">{s.name}</p>
                      <p className="text-sm text-muted-foreground">Profit {money(profitCents)}, break-even {breakEvenText(breakEvenUnits)}. {s.date}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" aria-label={`Open ${s.name}`} onClick={() => { update(toForm(s)); setMessage(`You are looking at “${s.name}”.`); }}>Open</Button>
                      <ConfirmDeleteItem url={`${api}/scenarios/${s.id}`} title="Delete this scenario?" description="Your real figures do not change. This action cannot be undone." />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

const GROUPS: Record<CostType, string> = { startup: "Startup costs and equipment", fixed: "Fixed monthly costs", variable: "Costs per sale" };
const percent = (value: number | null) => (value === null ? "No revenue" : `${value}%`);
const runway = ({ budgetCents }: Simulation, month: number | null) =>
  budgetCents === null ? "Unknown" : month === null ? "Not in the first year" : month === 0 ? "Before opening" : `In month ${month}`;

/** A value to drag or to type. The slider reaches three times the current value (1,000 for a new amount), typing reaches further. */
function Slider({ id, label, value, start, money, optional, onChange }: { id: string; label: string; value: string; start: number; money?: boolean; optional?: boolean; onChange: (value: string) => void }) {
  const number = money ? parseMoney(value) : wholeNumber(value);
  const wrong = number === null && !(optional && value.trim() === "");
  const most = start > 0 ? start * 3 : money ? 100_000 : 100;
  // About a hundred positions, in steps such as 1, 10 or 100.
  const step = Math.max(1, 10 ** Math.floor(Math.log10(most / 50)));
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] items-center gap-x-4 gap-y-1">
      <label htmlFor={id} className="text-sm font-medium break-words">{label}</label>
      <Input id={id} inputMode={money ? "decimal" : "numeric"} value={value} aria-invalid={wrong} onChange={(event) => onChange(event.target.value)} className="row-span-2 text-right" />
      <input type="range" aria-label={`${label}, slider`} min={0} max={Math.ceil(most / step) * step} step={step} value={number ?? 0} onChange={(event) => onChange(money ? moneyToInput(Number(event.target.value)) : event.target.value)} className="h-6 w-full cursor-pointer accent-primary" />
    </div>
  );
}

function NewCost({ onAdd }: { onAdd: (label: string, type: CostType) => void }) {
  const [label, setLabel] = useState("");
  const [type, setType] = useState<CostType>("startup");
  return (
    <form
      className="grid items-end gap-3 border-t pt-6 sm:grid-cols-[minmax(0,1fr)_12rem_auto]"
      onSubmit={(event) => {
        event.preventDefault();
        onAdd(label.trim(), type);
        setLabel("");
      }}
    >
      <Field id="new-cost" label="Add a cost"><Input value={label} required minLength={2} maxLength={100} onChange={(event) => setLabel(event.target.value)} /></Field>
      <Field id="new-cost-type" label="Type"><Select value={type} onChange={(event) => setType(event.target.value as CostType)}>{Object.entries(COST_TYPES).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</Select></Field>
      <Button type="submit" variant="outline">Add</Button>
    </form>
  );
}
