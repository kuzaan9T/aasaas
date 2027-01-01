import Link from "next/link";
import { AdviserMark } from "@/components/adviser-mark";
import { Disclosure } from "@/components/disclosure";
import { Button } from "@/components/ui/button";
import overview from "@/images/product/overview.webp";
import overviewTall from "@/images/product/overview-tall.webp";
import { advisers, conclusion, question } from "./demo/example";
import { getVisitor } from "@/lib/session";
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

const TRUST = [
  ["Every statement shows its basis", "You see whether it comes from a web source, from you, from a calculation, or whether it is an assumption that still needs proof."],
  ["The numbers are calculated", "Profit, break-even and cash balance come from your own prices and costs. The application calculates them, not an AI model."],
  ["Nothing changes without you", "The specialists only propose. Your plan, figures and tasks change when you approve them, and the history shows every step."],
];

const QUESTIONS = [
  ["Is Aasaas free?", "Yes. Aasaas is currently free of charge. Daily and monthly limits apply to the AI features."],
  ["Do I need a finished idea?", "No. One or two sentences are enough to start. The team asks for the details that are missing."],
  ["Can the AI be wrong?", "Yes. AI can make mistakes, even when it shows a source. That is why assumptions are marked and a Critic questions the other reports. Check important information before you spend money."],
  ["Who receives my information?", "Other users cannot open your businesses. When you start AI work, the information needed for it goes to our AI provider. The Privacy Policy names every service we use."],
  ["Can I delete everything?", "Yes. You can delete a single business, or your account with all of its businesses, at any time. Backups are removed after up to 16 days."],
];

const title = "text-3xl leading-tight font-semibold tracking-tight sm:text-4xl";
const width = "mx-auto max-w-[90rem] px-4 sm:px-6 lg:px-16 xl:px-20";

export default async function LandingPage() {
  const loggedIn = Boolean(await getVisitor());
  return (
    <>
      <Hero loggedIn={loggedIn} />
      <section className={`${width} pt-16 sm:pt-24`}>
        <div className="grid gap-x-12 gap-y-4 lg:grid-cols-2 lg:items-end">
          <h2 className={title}>See what needs your decision today</h2>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">Your tasks, open decisions, risks and money stand on one page, and your AI team is one question away.</p>
        </div>
        <figure className="mt-10">
          <picture>
            <source media="(max-width: 639px)" srcSet={overviewTall.src} width={overviewTall.width} height={overviewTall.height} />
            <img src={overview.src} width={overview.width} height={overview.height} loading="lazy" alt="The overview of a laundry business in Aasaas, with tasks, a decision, two risks and suggested questions." className="h-auto w-full rounded-2xl border border-frame bg-frame" />
          </picture>
          <figcaption className="mt-3 text-sm text-muted-foreground">The Aasaas overview with sample data.</figcaption>
        </figure>
      </section>

      <section id="how" className={`${width} scroll-mt-4 py-16 sm:py-24`}>
        <h2 className={`max-w-2xl ${title}`}>From a business idea to an actionable plan</h2>
        <ol className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([name, text], i) => (
            <li key={name} className="border-t-4 border-brand pt-4">
              <h3 className="text-lg font-semibold"><span className="mr-2 text-primary">{i + 1}</span>{name}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-panel text-white">
        <div className={`${width} grid gap-x-16 gap-y-10 py-16 sm:py-24 lg:grid-cols-[2fr_3fr]`}>
          <div>
            <h2 className={title}>Let your advisers disagree before you pay</h2>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-white/85">In the Boardroom, advisers take a position, answer each other and can change their minds. Then you decide.</p>
            <Button asChild size="lg" className="mt-8"><Link href="/demo">Explore a demo</Link></Button>
          </div>
          <div>
            <p className="text-sm text-white/75">Example with sample data</p>
            <h3 className="mt-1 text-xl leading-snug font-semibold">{question}</h3>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {advisers.map(({ id, name, opening, reply }) => (
                <li key={id} className="rounded-2xl bg-white/8 p-5">
                  <p className="flex items-center gap-3 font-semibold"><AdviserMark id={id} small />{name}</p>
                  <p className="mt-3 leading-relaxed">{opening.said?.recommendation}</p>
                  <p className="mt-4 border-t border-white/20 pt-3 text-sm text-white/75">{reply.said?.changedMind ? "Changed position after the debate" : "Kept the position after the debate"}</p>
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-2xl bg-brand p-5 text-button-foreground">
              <p className="text-sm font-medium">The team recommends</p>
              <p className="mt-1 text-lg leading-snug font-semibold">{conclusion.recommendation}</p>
            </div>
          </div>
        </div>
      </section>

      <section id="specialists" className={`${width} scroll-mt-4 py-16 sm:py-24`}>
        <h2 className={title}>Seven specialists, one plan</h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          Market research, financial analysis and marketing each require different expertise. Aasaas brings these perspectives together, and you make the decisions.
        </p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TEAM.map(([id, role, work]) => (
            <li key={id} className="flex gap-4 rounded-2xl border bg-card p-5 last:sm:col-span-2 last:lg:col-span-2">
              <AdviserMark id={id} />
              <div>
                <h3 className="font-semibold">{role}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{work}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-accent">
        <div className={`${width} py-16 sm:py-24`}>
          <h2 className={`max-w-2xl ${title}`}>Advice you can check</h2>
          <dl className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3">
            {TRUST.map(([name, text]) => (
              <div key={name}>
                <dt className="text-lg font-semibold">{name}</dt>
                <dd className="mt-2 leading-relaxed">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="questions" className={`${width} grid scroll-mt-4 gap-x-16 gap-y-8 py-16 sm:py-24 lg:grid-cols-[2fr_3fr]`}>
        <h2 className={title}>Questions before you start</h2>
        <div className="divide-y border-y">
          {QUESTIONS.map(([name, text], i) => (
            <Disclosure key={name} summary={name} open={i === 0} className="py-2 text-lg">
              <p className="max-w-prose pb-3 pl-6 text-base leading-relaxed text-muted-foreground">{text}</p>
            </Disclosure>
          ))}
        </div>
      </section>

      <section className={`${width} pb-16 sm:pb-24`}>
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 rounded-3xl bg-panel p-8 text-white sm:p-12">
          <div>
            <h2 className={title}>Your idea is enough to begin</h2>
            <p className="mt-3 max-w-xl text-lg text-white/85">Write one sentence. You can add your city, budget and customers later.</p>
          </div>
          <Button asChild size="lg"><Link href="/#idea">Describe your idea</Link></Button>
        </div>
      </section>
    </>
  );
}
