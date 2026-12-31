import Link from "next/link";
import { BreakEven } from "@/components/break-even";
import { BasisLabel } from "@/components/claims";
import { DebateRounds, Recommendation } from "@/components/debate";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { advisers, conclusion, finance, question } from "./example";

const TEAM = [
  ["Market Researcher", "Searches for competitors and customers, and says when it finds nothing reliable."],
  ["Business Analyst", "Works out who pays, for what, and why they would choose you."],
  ["Operations Planner", "Lists the equipment, people and suppliers you need before opening."],
  ["Financial Analyst", "Estimates costs and prices. The calculations are done by code, not by AI."],
  ["Marketing Strategist", "Suggests how to reach the first customers and how to measure it."],
  ["Critic", "Looks for weak assumptions and contradictions in everyone else's work."],
  ["Project Manager", "Combines the results and turns what you approve into tasks."],
];

const EVIDENCE = [
  ["source", "Links to a page that a search really returned. Open it and read it yourself."],
  ["founder", "Something you wrote or answered about your business."],
  ["assumption", "The AI's own estimate. Find out the truth before you spend money on it."],
] as const;

export default function LandingPage() {
  return (
    <>
      <h1 className="max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight sm:text-6xl">
        A business idea needs more than one opinion.
      </h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
        Most people starting a small business cannot pay a researcher, an analyst and an accountant. Aasaas is a team
        of AI specialists that plans your business, shows its sources and argues about the risks. You make the
        decisions.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        <Button asChild size="lg">
          <Link href="/register">Create an account</Link>
        </Button>
        <a href="#boardroom" className="py-2 font-medium text-primary underline">See a debate</a>
      </div>

      <section id="boardroom" className="mt-24 scroll-mt-6 border-t-8 border-brand pt-8">
        <p className="font-medium text-brand-ink">An example we wrote. In the app, the advisers answer about your own business.</p>
        <h2 className="mt-3 max-w-3xl text-3xl leading-tight font-semibold sm:text-4xl">{question}</h2>
        <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">
          This is the Boardroom. You bring a decision, two or three advisers argue about it, and the Critic checks them.
        </p>
        <div className="mt-10">
          <DebateRounds debate={{ advisers }} sources={{}} />
        </div>
        <div className="mt-12">
          <Recommendation conclusion={conclusion} />
        </div>
        <p className="mt-8 max-w-xl text-lg leading-relaxed">
          Then it is your turn: approve it, reject it, ask for more research or decide later. Nothing happens to your plan until you choose.
        </p>
      </section>

      <section className="mt-24">
        <h2 className="text-3xl font-semibold">You see what each statement stands on</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-3">
          {EVIDENCE.map(([basis, meaning]) => (
            <div key={basis}>
              <dt><BasisLabel basis={basis} sourceRefs={[]} sources={{}} /></dt>
              <dd className="mt-2 text-muted-foreground">{meaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-24">
        <h2 className="text-3xl font-semibold">You know how many sales you need</h2>
        <p className="mt-3 mb-6 max-w-xl leading-relaxed text-muted-foreground">
          Change a price or a cost, and the app calculates the result again. The figures below belong to the example above.
        </p>
        <BreakEven finance={finance} money={(cents) => formatMoney(cents, "USD")} />
      </section>

      <section className="mt-24">
        <h2 className="text-3xl font-semibold">The team</h2>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Seven specialists share the work. Each one sees your business, your answers and what the others found.
        </p>
        <dl className="mt-6 divide-y border-y">
          {TEAM.map(([role, work]) => (
            <div key={role} className="grid gap-1 py-4 sm:grid-cols-[14rem_1fr]">
              <dt className="font-medium">{role}</dt>
              <dd className="text-muted-foreground">{work}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-24 max-w-2xl">
        <h2 className="text-3xl font-semibold">How it works</h2>
        <ol className="mt-5 list-decimal space-y-3 pl-7">
          <li>Describe your idea, your city and the money you have. The team asks about what is missing.</li>
          <li>They research and write seven reports. Every statement shows a source, or is marked as an assumption.</li>
          <li>You approve or reject the plan. Approved steps become tasks.</li>
          <li>Take a hard choice to the Boardroom. Advisers argue it out in front of you, and you decide.</li>
          <li>Add a real price or customer feedback. Only the affected parts of the plan are written again.</li>
        </ol>
        <Button asChild size="lg" className="mt-8">
          <Link href="/register">Create an account</Link>
        </Button>
      </section>
    </>
  );
}
