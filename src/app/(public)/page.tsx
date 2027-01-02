import Link from "next/link";
import { AdviserMark } from "@/components/adviser-mark";
import { Disclosure } from "@/components/disclosure";
import { Button } from "@/components/ui/button";
import overview from "@/images/product/overview.webp";
import overviewTall from "@/images/product/overview-tall.webp";
import { advisers, conclusion, question } from "./demo/example";
import { getVisitor } from "@/lib/session";
import { CopyFilmLink, Film } from "./film";
import { Hero } from "./hero";

const STEPS = [
  ["Describe your idea", "In your own words. The team asks for important details that are missing."],
  ["Review the research", "Seven specialists write your plan. Every statement shows where it comes from."],
  ["Test your decisions", "Advisers debate a difficult decision in the Boardroom and challenge each other."],
  ["Approve and act", "Only your approval changes the plan. Approved work becomes your tasks."],
];

const QUESTIONS = [
  ["Who are the seven specialists?", "A Market Researcher, Business Analyst, Operations Planner, Financial Analyst, Marketing Strategist and Critic each study one side of your business. The Project Manager combines their work into one plan."],
  ["Is Aasaas free?", "Yes. Aasaas is currently free of charge. Daily and monthly limits apply to the AI features."],
  ["Do I need a finished idea?", "No. One or two sentences are enough to start. The team asks for the details that are missing."],
  ["Can the AI be wrong?", "Yes. AI can make mistakes, even when it shows a source. Profit, break-even and cash balance are calculated by the application, not by an AI model. That is why assumptions are marked and a Critic questions the other reports. Check important information before you spend money."],
  ["Who receives my information?", "Other users cannot open your businesses. When you start AI work, the information needed for it goes to our AI provider. The Privacy Policy names every service we use."],
  ["Can I delete everything?", "Yes. You can delete a single business, or your account with all of its businesses, at any time. Backups are removed after up to 16 days."],
];

const title = "text-[1.6875rem] leading-tight font-bold tracking-tight sm:text-4xl";
const width = "mx-auto max-w-[80rem] px-4 sm:px-6 lg:px-16";

export default async function LandingPage() {
  const loggedIn = Boolean(await getVisitor());
  return (
    <>
      <Hero loggedIn={loggedIn} />
      <section id="film" className="scroll-mt-4 bg-frame text-white">
        <div className={`${width} py-16 text-center sm:py-24`}>
          <h2 className={title}>See Aasaas in two and a half minutes</h2>
          <p className="mt-3 mb-9 text-lg text-white/80 sm:mb-14">One laundry business, from the first idea to the first tasks.</p>
          <Film />
          <CopyFilmLink />
        </div>
      </section>

      <section className={`${width} pt-16 sm:pt-24`}>
        <h2 className={title}>See what to do next, every day</h2>
        <p className="mt-3 text-lg text-muted-foreground">One clear action, your AI team, and the three figures that matter.</p>
        <figure className="mt-9">
          <picture>
            <source media="(max-width: 639px)" srcSet={overviewTall.src} width={overviewTall.width} height={overviewTall.height} />
            <img src={overview.src} width={overview.width} height={overview.height} loading="lazy" alt="The overview of a laundry business in Aasaas: a Boardroom decision that is waiting, a question box for the AI team, three tasks and three figures." className="h-auto w-full rounded-lg border" />
          </picture>
          <figcaption className="mt-3 text-sm text-muted-foreground">The Aasaas overview with sample data.</figcaption>
        </figure>
      </section>

      <section id="how" className={`${width} scroll-mt-4 py-16 sm:py-24`}>
        <h2 className={`max-w-2xl ${title}`}>From an idea to a plan you can act on</h2>
        <ol className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([name, text]) => (
            <li key={name} className="border-t-3 border-brand pt-4">
              <h3 className="text-lg font-semibold">{name}</h3>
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
    </>
  );
}
