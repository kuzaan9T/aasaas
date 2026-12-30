import Link from "next/link";
import { Button } from "@/components/ui/button";

const TEAM = [
  ["Market Researcher", "Searches for competitors and customers, and says when it finds nothing reliable."],
  ["Business Analyst", "Works out who pays, for what, and why they would choose you."],
  ["Operations Planner", "Lists the equipment, people and suppliers you need before opening."],
  ["Financial Analyst", "Estimates costs and prices. The calculations are done by code, not by AI."],
  ["Marketing Strategist", "Suggests how to reach the first customers and how to measure it."],
  ["Critic", "Looks for weak assumptions and contradictions in everyone else's work."],
  ["Project Manager", "Combines the results and turns what you approve into tasks."],
];

export default function LandingPage() {
  return (
    <>
      <h1 className="max-w-2xl text-3xl font-semibold sm:text-5xl sm:leading-tight">
        A business idea needs more than one opinion.
      </h1>
      <p className="mt-5 max-w-xl text-lg text-muted-foreground">
        Most people starting a small business cannot pay a researcher, an analyst and an accountant. Aasaas is a team
        of AI specialists that plans your business, shows its sources and argues about the risks. You make the
        decisions.
      </p>
      <Button asChild size="lg" className="mt-8">
        <Link href="/register">Create an account</Link>
      </Button>

      <section className="mt-20">
        <h2 className="text-xl font-semibold">The team</h2>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Aasaas is still being built. Today you can create an account and record your business. The agents below are
          added next.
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
    </>
  );
}
