"use client";

import { useState } from "react";
import { chartTicks } from "@/lib/chart-ticks";
import { SCENARIOS, SCENARIO_NAMES, type Scenario } from "@/lib/finance";
import { formatMoney } from "@/lib/money";

type Props = { /** What the amounts are: net cash flow or cash balance. */ label: string; currency: string; /** Cents at the start and after each of the 12 months. */ lines: Record<Scenario, number[]> };

const MONTHS = 12;
const x = (month: number) => (month / MONTHS) * 100;

/** Three possible first years. The expected one stands out, the other two show the range. */
export function CashChart({ label, currency, lines }: Props) {
  const [month, setMonth] = useState<number | null>(null);
  const all = SCENARIOS.flatMap((s) => lines[s]);
  const ticks = chartTicks(Math.min(...all), Math.max(...all));
  const top = ticks.at(-1) ?? 0;
  const range = top - (ticks[0] ?? 0) || 1;
  const y = (cents: number) => ((top - cents) / range) * 100;
  // The area between the careful and the good case: the founder should expect something inside it.
  const between = [...lines.optimistic.map((cents, i) => [i, cents] as const), ...lines.conservative.map((cents, i) => [i, cents] as const).reverse()];
  const money = (cents: number) => formatMoney(cents, currency);
  const shown = month ?? MONTHS;

  return (
    <div>
      <p className="font-medium">{label} {shown === 0 ? "at opening" : `after ${shown} ${shown === 1 ? "month" : "months"}`}</p>
      <dl className="mt-3 grid grid-cols-3 items-end gap-3">
        {SCENARIOS.map((s) => (
          <div key={s}>
            <dt className="flex items-center gap-2 text-sm text-muted-foreground">
              <span aria-hidden="true" className={`w-4 border-t-2 ${STYLE[s].key}`} />
              {SCENARIO_NAMES[s]}
            </dt>
            <dd className={`mt-0.5 font-semibold ${s === "base" ? "text-lg sm:text-2xl" : "text-sm sm:text-lg"} ${(lines[s][shown] ?? 0) < 0 ? "text-destructive" : ""}`}>{money(lines[s][shown] ?? 0)}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex gap-3">
        <div aria-hidden="true" className="relative w-11 shrink-0 text-right text-xs text-muted-foreground">
          {ticks.map((tick) => <span key={tick} style={{ top: `${y(tick)}%` }} className="absolute right-0 -translate-y-1/2">{short(tick)}</span>)}
        </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Month"
        aria-valuemin={0}
        aria-valuemax={MONTHS}
        aria-valuenow={shown}
        aria-valuetext={`${label}, month ${shown}: ${SCENARIOS.map((s) => `${SCENARIO_NAMES[s]} ${money(lines[s][shown] ?? 0)}`).join(", ")}`}
        onKeyDown={(event) => {
          const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
          if (step) setMonth(Math.min(MONTHS, Math.max(0, shown + step)));
        }}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setMonth(Math.min(MONTHS, Math.max(0, Math.round(((event.clientX - box.left) / box.width) * MONTHS))));
        }}
        onPointerLeave={(event) => event.pointerType === "mouse" && setMonth(null)}
        className="relative h-60 min-w-0 flex-1 cursor-crosshair touch-pan-y"
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
          {ticks.map((tick) => <line key={tick} x1="0" x2="100" y1={y(tick)} y2={y(tick)} className={tick === 0 ? "stroke-foreground/70" : "stroke-border"} vectorEffect="non-scaling-stroke" />)}
          <polygon points={between.map(([i, cents]) => `${x(i)},${y(cents)}`).join(" ")} className="fill-primary/8" />
          {month !== null && <line x1={x(month)} x2={x(month)} y1="0" y2="100" className="stroke-input" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
          {SCENARIOS.map((s) => (
            <polyline
              key={s}
              points={lines[s].map((cents, i) => `${x(i)},${y(cents)}`).join(" ")}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className={STYLE[s].line}
            />
          ))}
        </svg>
        {month !== null &&
          SCENARIOS.map((s) => (
            <span key={s} aria-hidden="true" style={{ left: `${x(month)}%`, top: `${y(lines[s][month] ?? 0)}%` }} className={`absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-background ${STYLE[s].dot}`} />
          ))}
      </div>
      </div>
      <div aria-hidden="true" className="relative mt-3 ml-14 h-4 text-xs text-muted-foreground">
        <span className="absolute left-0">Opening</span>
        {[3, 6, 9].map((m) => <span key={m} style={{ left: `${x(m)}%` }} className="absolute -translate-x-1/2">{m}</span>)}
        <span className="absolute right-0">12 months</span>
      </div>
    </div>
  );
}

/** 150000 cents -> "1.5K", so the axis stays narrow. The exact amounts are written above the chart. */
const short = (cents: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(cents / 100);

const STYLE: Record<Scenario, { line: string; key: string; dot: string }> = {
  conservative: { line: "stroke-input stroke-2 [stroke-dasharray:5_4]", key: "border-dashed border-input", dot: "bg-input" },
  base: { line: "stroke-primary stroke-3", key: "border-primary", dot: "bg-primary" },
  optimistic: { line: "stroke-input stroke-2", key: "border-input", dot: "bg-input" },
};
