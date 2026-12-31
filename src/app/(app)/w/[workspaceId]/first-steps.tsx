import Link from "next/link";
import { AGENT_IDS, type AgentId } from "@/agents/agents";
import { AdviserMark } from "@/components/adviser-mark";
import { Fold } from "@/components/fold";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { ROLES } from "@/lib/chat-schema";

export type FirstStep = { title: string; text: string; done: boolean; href: string; go: string; /** Not possible yet, for this reason. */ later?: string };

/** The way from an idea to the first decision. Every step is checked against what is really saved. */
export function FirstSteps({ steps }: { steps: FirstStep[] }) {
  const done = steps.filter((s) => s.done).length;
  const current = steps.findIndex((s) => !s.done && !s.later);
  return (
    <section aria-label="First steps" className="min-w-0 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-lg font-semibold">Your first steps</h2>
        <p className="text-sm text-muted-foreground">{done} of {steps.length} completed</p>
      </div>
      <div aria-hidden="true" className="mt-3 flex h-2 gap-1">
        {steps.map((s) => <span key={s.title} className={`flex-1 rounded-full ${s.done ? "bg-brand" : "bg-secondary"}`} />)}
      </div>
      <ol className="mt-2 divide-y">
        {steps.map((s, i) => (
          <li key={s.title} className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 py-4 last:pb-0 sm:grid-cols-[2rem_minmax(0,1fr)_auto]">
            <span className={`grid size-8 place-items-center self-start rounded-full text-sm font-semibold ${s.done ? "bg-brand text-button-foreground" : i === current ? "bg-foreground text-background" : "border border-input text-muted-foreground"}`}>
              {s.done ? <><Icon name="check" className="size-4" /><span className="sr-only">Completed</span></> : i + 1}
            </span>
            <div className="min-w-0">
              <h3 className="font-semibold">{s.title}</h3>
              <p className="mt-0.5 text-sm break-words text-muted-foreground">{s.later && !s.done ? s.later : s.text}</p>
            </div>
            {(!s.later || s.done) && (
              <Button asChild size="sm" variant={i === current ? "default" : "outline"} className="col-start-2 justify-self-start sm:col-start-3">
                <Link href={s.href}>{s.done ? "View" : s.go}</Link>
              </Button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Who will work on the plan, with the names the founder gave them. */
export function MeetTheTeam({ names }: { names: Record<AgentId, string> }) {
  return (
    <Fold title="Meet your seven AI specialists" side={<Link href="/account/team" className="text-sm font-medium text-primary underline">Adjust the team</Link>}>
      <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
        {AGENT_IDS.map((id) => (
          <li key={id} className="flex gap-3">
            <AdviserMark id={id} small />
            <p className="min-w-0 text-sm"><span className="block font-semibold break-words">{names[id]}</span><span className="text-muted-foreground">{ROLES[id]}</span></p>
          </li>
        ))}
      </ul>
    </Fold>
  );
}
