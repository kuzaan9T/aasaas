import type { Metadata } from "next";
import Link from "next/link";
import { BreakEven } from "@/components/break-even";
import { BasisLabel } from "@/components/claims";
import { DebateRounds, Recommendation } from "@/components/debate";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { advisers, conclusion, finance, question } from "./example";

export const metadata: Metadata = { title: "Demo" };

const EVIDENCE = [
  ["source", "Links to a page that a search really returned. Open it and read it yourself."],
  ["founder", "Something you wrote or answered about your business."],
  ["assumption", "The AI's own estimate. Find out the truth before you spend money on it."],
] as const;

export default function DemoPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <p className="font-medium text-brand-ink">An example we wrote. In the app, the advisers answer about your own business.</p>
      <h1 className="mt-3 max-w-3xl text-3xl leading-tight font-semibold tracking-tight sm:text-5xl sm:leading-[1.1]">{question}</h1>
      <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
        This is the Boardroom. You bring a decision, two or three advisers argue about it, and the Critic checks them.
      </p>
      <div className="mt-10">
        <h2 className="mb-6 text-2xl font-semibold tracking-tight">The debate</h2>
        <DebateRounds debate={{ advisers }} sources={{}} />
      </div>
      <div className="mt-12">
        <Recommendation conclusion={conclusion} />
      </div>
      <p className="mt-8 max-w-xl text-lg leading-relaxed">
        Then it is your turn: approve it, reject it, ask for more research or decide later. Nothing happens to your plan until you choose.
      </p>

      <section className="mt-20">
        <h2 className="text-3xl font-semibold tracking-tight">You see what each statement stands on</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-3">
          {EVIDENCE.map(([basis, meaning]) => (
            <div key={basis}>
              <dt><BasisLabel basis={basis} sourceRefs={[]} sources={{}} /></dt>
              <dd className="mt-2 text-muted-foreground">{meaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-20">
        <h2 className="text-3xl font-semibold tracking-tight">You know how many sales you need</h2>
        <p className="mt-3 mb-6 max-w-xl leading-relaxed text-muted-foreground">
          Change a price or a cost, and the app calculates the result again. The figures below belong to the example above.
        </p>
        <BreakEven finance={finance} money={(cents) => formatMoney(cents, "USD")} />
      </section>
      <Button asChild size="lg" className="mt-12">
        <Link href="/">Describe your own idea</Link>
      </Button>
    </div>
  );
}
