"use client";

import { useState } from "react";
import { SCENARIOS, SCENARIO_NAMES, type Scenario } from "@/lib/finance";
import { formatMoney } from "@/lib/money";

type Props = { /** What the amounts are: net cash flow or cash balance. */ label: string; currency: string; /** Cents at the start and after each of the 12 months. */ lines: Record<Scenario, number[]> };

const MONTHS = 12;
const x = (month: number) => (month / MONTHS) * 100;

/** Three possible first years. The expected one stands out, the other two show the range. */
export function CashChart({ label, currency, lines }: Props) {
  const [month, setMonth] = useState<number | null>(null);
  const all = [0, ...SCENARIOS.flatMap((s) => lines[s])];
  const top = Math.max(...all);
  const range = top - Math.min(...all) || 1;
  const y = (cents: number) => ((top - cents) / range) * 100;
  const money = (cents: number) => formatMoney(cents, currency);
  const shown = month ?? MONTHS;

  return (
    <div>
      <p className="font-medium">{label} {shown === 0 ? "at opening" : `after ${shown} ${shown === 1 ? "month" : "months"}`}</p>
      <dl className="mt-2 grid grid-cols-3 gap-3">
        {SCENARIOS.map((s) => (
          <div key={s}>
            <dt className="flex items-center gap-2 text-sm text-muted-foreground">
              <span aria-hidden="true" className={`w-4 border-t-2 ${STYLE[s].key}`} />
              {SCENARIO_NAMES[s]}
            </dt>
            <dd className={`mt-0.5 text-sm font-semibold sm:text-base ${(lines[s][shown] ?? 0) < 0 ? "text-destructive" : ""}`}>{money(lines[s][shown] ?? 0)}</dd>
          </div>
        ))}
      </dl>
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
        className="relative mt-5 h-52 cursor-crosshair touch-pan-y"
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
          <line x1="0" x2="100" y1={y(0)} y2={y(0)} className="stroke-input" vectorEffect="non-scaling-stroke" />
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
        <span style={{ top: `${y(0)}%` }} className={`absolute left-0 bg-background pr-1 text-xs text-muted-foreground ${y(0) > 50 ? "-translate-y-full" : ""}`}>{money(0)}</span>
        {month !== null &&
          SCENARIOS.map((s) => (
            <span key={s} aria-hidden="true" style={{ left: `${x(month)}%`, top: `${y(lines[s][month] ?? 0)}%` }} className={`absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-background ${STYLE[s].dot}`} />
          ))}
      </div>
      <div aria-hidden="true" className="mt-2 flex justify-between text-xs text-muted-foreground">
        <span>Opening</span>
        <span>12 months</span>
      </div>
    </div>
  );
}

const STYLE: Record<Scenario, { line: string; key: string; dot: string }> = {
  conservative: { line: "stroke-input stroke-2 [stroke-dasharray:5_4]", key: "border-dashed border-input", dot: "bg-input" },
  base: { line: "stroke-primary stroke-3", key: "border-primary", dot: "bg-primary" },
  optimistic: { line: "stroke-input stroke-2", key: "border-input", dot: "bg-input" },
};
