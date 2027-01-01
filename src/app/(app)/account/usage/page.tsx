import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { formatDate } from "@/lib/format-date";
import { requireUserPage } from "@/lib/session";
import { userUsage } from "@/lib/usage";

export const metadata: Metadata = { title: "Usage" };

export default async function UsagePage() {
  const user = await requireUserPage();
  const { month, all, today, businesses, sharedLimitReached, activity } = await userUsage(user.id);
  const dollars = (amount: number) => `USD ${amount.toFixed(2)}`;
  const rows: [string, number | string, number | string][] = [
    ["Plans and plan updates", month.plans, all.plans],
    ["Boardroom sessions", month.debates, all.debates],
    ["Conversations", month.conversations, all.conversations],
    ["Documents uploaded", month.documents, all.documents],
    ["Assignments completed by your AI team", month.assignments, all.assignments],
    ["AI and search requests", month.requests, all.requests],
    ["Estimated cost of these requests", dollars(month.dollars), dollars(all.dollars)],
  ];
  return (
    <div className="max-w-3xl space-y-14">
      <PageTitle title="Usage">What you and your AI team have done in Aasaas. Aasaas pays the AI costs. You are not charged for them.</PageTitle>
      <section>
        <h2 className="text-xl font-semibold">Today</h2>
        {sharedLimitReached && <p className="mt-3 border-l-4 border-brand pl-4">Aasaas has almost reached its AI limit for today, so new AI work may have to wait until tomorrow.</p>}
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <Meter label="Plans, debates and documents started" used={today.jobs} limit={today.jobLimit} />
          <Meter label="Questions asked in conversations" used={today.questions} limit={today.questionLimit} />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">These limits start again every day at midnight UTC.</p>
      </section>
      <section>
        <h2 className="text-xl font-semibold">Your activity</h2>
        <p className="mt-1 text-muted-foreground">From the {businesses === 1 ? "business" : `${businesses} businesses`} in your account. Deleted items are not included.</p>
        <table className="mt-4 w-full">
          <thead>
            <tr className="border-b text-left text-sm text-muted-foreground"><th className="py-2 pr-3 font-medium"><span className="sr-only">Activity</span></th><th className="py-2 pr-3 text-right font-medium">Last 30 days</th><th className="py-2 text-right font-medium">Total</th></tr>
          </thead>
          <tbody className="divide-y border-b">
            {rows.map(([label, recent, total]) => (
              <tr key={label}><th scope="row" className="py-3 pr-3 text-left font-normal">{label}</th><td className="py-3 pr-3 text-right font-semibold whitespace-nowrap">{recent}</td><td className="py-3 text-right whitespace-nowrap">{total}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      {activity.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Recent activity</h2>
          <ul className="mt-3 divide-y border-y text-[0.9375rem]">
            {activity.map((a) => (
              <li key={a.id} className="flex justify-between gap-4 py-3">
                <span className="min-w-0 break-words">{a.action}{a.detail && `: ${a.detail}`}<span className="block text-sm text-muted-foreground">{a.business}</span></span>
                <span className="shrink-0 text-sm text-muted-foreground">{formatDate(a.date)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Meter({ label, used, limit }: { label: string; used: number; limit: number }) {
  return (
    <div>
      <p className="flex items-baseline justify-between gap-3"><span className="text-sm">{label}</span><span className="font-semibold whitespace-nowrap">{used} of {limit}</span></p>
      <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-secondary"><div style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} className="h-full bg-primary" /></div>
    </div>
  );
}
