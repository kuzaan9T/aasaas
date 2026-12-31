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
  ["source", "Links to a page found by web search. We recommend reviewing the source directly."],
  ["founder", "Information you entered about your business."],
  ["calculated", "Calculated by the application from your prices and costs, never by an AI agent."],
  ["recommendation", "Professional advice from an agent. It is a proposal for you to judge, not a fact."],
  ["assumption", "An AI estimate that has not been verified. Confirm it before committing money."],
] as const;

export default function DemoPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <p className="font-medium text-brand-ink">Illustrative example with sample data. In Aasaas, the advisers respond to your own business.</p>
      <h1 className="mt-3 max-w-3xl text-3xl leading-tight font-semibold tracking-tight sm:text-5xl sm:leading-[1.1]">{question}</h1>
      <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
        In the Boardroom, two or three advisers debate your decision and the Critic examines their reasoning.
      </p>
      <div className="mt-10">
        <h2 className="mb-6 text-2xl font-semibold tracking-tight">The debate</h2>
        <DebateRounds debate={{ advisers }} sources={{}} />
      </div>
      <div className="mt-12">
        <Recommendation conclusion={conclusion} />
      </div>
      <p className="mt-8 max-w-xl text-lg leading-relaxed">
        The final decision is yours: approve the recommendation, reject it, request more research or decide later. Your plan does not change until you decide.
      </p>

      <section className="mt-20">
        <h2 className="text-3xl font-semibold tracking-tight">See the basis of every statement</h2>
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
        <h2 className="text-3xl font-semibold tracking-tight">Know how many sales you need</h2>
        <p className="mt-3 mb-6 max-w-xl leading-relaxed text-muted-foreground">
          Results update whenever you change a price or a cost. These sample figures belong to the example above.
        </p>
        <BreakEven finance={finance} money={(cents) => formatMoney(cents, "USD")} />
      </section>
      <Button asChild size="lg" className="mt-12">
        <Link href="/">Describe your own idea</Link>
      </Button>
    </div>
  );
}
