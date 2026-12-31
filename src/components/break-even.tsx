import { SCENARIOS, SCENARIO_NAMES, type calculateFinance } from "@/lib/finance";

type Props = { finance: ReturnType<typeof calculateFinance>; money: (cents: number) => string; /** For the dashboard, where it stands beside other panels. */ compact?: boolean };

/** The most important question of a small business: are the expected sales enough? */
export function BreakEven({ finance, money, compact }: Props) {
  const { breakEvenUnits: needed, scenarios } = finance;
  const { units, profitCents } = scenarios.base;
  const most = Math.max(needed ?? 0, scenarios.optimistic.units, 1);
  const width = (sales: number) => `${(sales / most) * 100}%`;
  const missing = needed === null ? 0 : needed - units;
  return (
    <section className={`grid bg-panel text-white ${compact ? "content-between gap-5 rounded-2xl p-5" : "gap-8 rounded-lg p-6 sm:p-8 xl:grid-cols-2 xl:gap-12"}`}>
      <div>
        <h2 className={compact ? "text-2xl leading-snug font-semibold" : "text-3xl leading-tight font-semibold sm:text-4xl"}>
          {profitCents < 0
            ? `At ${units} sales per month, the estimated loss is ${money(-profitCents)}`
            : `At ${units} sales per month, the estimated profit is ${money(profitCents)}`}
        </h2>
        <p className={compact ? "mt-2 text-sm text-white/85" : "mt-3 text-lg text-white/85"}>
          {needed === null
            ? "The current price does not cover the cost of each sale, so the business cannot break even."
            : missing > 0
              ? `The break-even point is ${needed} sales per month, ${missing} more than you expect.`
              : `The break-even point is ${needed} sales per month, so your expected sales would cover your costs.`}
        </p>
        <p className={compact ? "mt-1 text-sm text-white/75" : "mt-3 text-sm text-white/75"}>Estimate based on the figures entered, before tax.</p>
      </div>
      <div className={compact ? "" : "self-center"}>
        <p className="text-sm text-white/85">Sales per month</p>
        <div className={`mt-2 grid ${compact ? "grid-cols-[auto_minmax(3rem,1fr)_auto]" : "grid-cols-[5.75rem_minmax(0,1fr)_2.5rem]"} items-center gap-x-3 text-sm`}>
          <ul className="contents">
            {SCENARIOS.map((name, i) => {
              const sales = scenarios[name].units;
              return (
                <li key={name} className="contents">
                  <span style={{ gridRow: i + 1 }} className="col-start-1 py-2">
                    {SCENARIO_NAMES[name]}
                    {compact && <span className="block text-white/75">{scenarios[name].profitCents < 0 ? "Loss" : "Profit"} {money(Math.abs(scenarios[name].profitCents))}</span>}
                  </span>
                  <span style={{ gridRow: i + 1 }} className="col-start-2">
                    <span
                      style={{ width: width(sales) }}
                      className={`block h-5 rounded-r ${needed !== null && sales >= needed ? "bg-white" : "bg-white/45"}`}
                    />
                  </span>
                  <span style={{ gridRow: i + 1 }} className="col-start-3 text-right font-semibold">{sales}</span>
                </li>
              );
            })}
          </ul>
          {needed !== null && (
            <span aria-hidden="true" style={{ gridRow: "1 / span 3" }} className="relative col-start-2 self-stretch">
              <span style={{ left: width(needed) }} className="absolute inset-y-0 -ml-px w-0.5 bg-brand" />
            </span>
          )}
        </div>
        {needed !== null && (
          <p className="mt-2 flex items-center gap-2 text-sm">
            <span aria-hidden="true" className="h-4 w-0.5 bg-brand" /> Break-even: {needed} sales
          </p>
        )}
      </div>
    </section>
  );
}
