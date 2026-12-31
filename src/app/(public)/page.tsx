import Link from "next/link";
import { AdviserMark } from "@/components/adviser-mark";
import { Button } from "@/components/ui/button";
import { Hero } from "./hero";

const STEPS = [
  ["Describe your idea", "Start in your own words. The team asks for any important details that are missing."],
  ["Review the research", "Receive seven reports. Each statement is labelled as a web source, your own information, a calculated result, a recommendation or an assumption."],
  ["Test your decisions", "Bring a difficult decision to the Boardroom, where advisers debate it and challenge each other."],
  ["Approve and act", "Nothing is added to your plan without your approval. Approved work becomes a list of tasks."],
];

const TEAM = [
  ["market_researcher", "Market Researcher", "Researches competitors and customers, and states when reliable information is unavailable."],
  ["business_analyst", "Business Analyst", "Defines your customers, your offer and how the business earns revenue."],
  ["operations_planner", "Operations Planner", "Identifies the equipment, people and suppliers you need before opening."],
  ["financial_analyst", "Financial Analyst", "Estimates costs, prices and sales. Results are calculated by the application, not by AI."],
  ["marketing_strategist", "Marketing Strategist", "Plans how to reach your first customers and measure the results."],
  ["critic", "Critic", "Identifies weak assumptions and contradictions in the other reports."],
  ["project_manager", "Project Manager", "Combines the findings into one plan and proposes the tasks to deliver it."],
] as const;

export default function LandingPage() {
  return (
    <>
      <Hero />
      <div className="mx-auto max-w-[90rem] px-4 sm:px-6 lg:px-16 xl:px-20">
        <section className="py-16 sm:py-24">
          <h2 className="max-w-2xl text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">From a business idea to an actionable plan</h2>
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
              Market research, financial analysis and marketing each require different expertise. Aasaas brings these perspectives together, and you make the decisions.
            </p>
          </div>
          <dl className="divide-y">
            {TEAM.map(([id, role, work]) => (
              <div key={id} className="grid gap-x-4 gap-y-2 py-4 first:pt-0 sm:grid-cols-[14rem_1fr] sm:items-center">
                <dt className="flex items-center gap-3 font-semibold"><AdviserMark id={id} small />{role}</dt>
                <dd className="text-muted-foreground">{work}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
