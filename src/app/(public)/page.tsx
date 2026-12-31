import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Hero } from "./hero";

const STEPS = [
  ["Describe the idea", "Your own words are enough. The team asks about what is missing."],
  ["Read the research", "Seven reports. Every statement shows its source, or is marked as an assumption."],
  ["Hear the arguments", "Take a hard choice to the Boardroom. The advisers disagree in front of you."],
  ["Decide and start", "Nothing joins your plan until you approve it. Then it becomes a list of tasks."],
];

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
      <Hero />
      <div className="mx-auto max-w-[90rem] px-4 sm:px-6 lg:px-16 xl:px-20">
        <section className="py-16 sm:py-24">
          <h2 className="max-w-2xl text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">From an idea to a plan you can question</h2>
          <ol className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text]) => (
              <li key={title} className="border-t-4 border-brand pt-4">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
          <Button asChild size="lg" className="mt-10">
            <Link href="/demo">Explore a demo</Link>
          </Button>
        </section>
        <section className="grid gap-8 border-t py-16 sm:py-24 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">Seven specialists, one plan</h2>
            <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">
              Most people starting a small business cannot pay a researcher, an analyst and an accountant. Here they share the work, and you make the decisions.
            </p>
          </div>
          <dl className="divide-y">
            {TEAM.map(([role, work]) => (
              <div key={role} className="grid gap-1 py-4 first:pt-0 sm:grid-cols-[14rem_1fr]">
                <dt className="font-semibold">{role}</dt>
                <dd className="text-muted-foreground">{work}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
