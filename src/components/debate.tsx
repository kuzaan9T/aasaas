import { type Adviser, type Debate, type Stage, type Turn, describeReplies, findAdviser, secondsSince } from "@/lib/debate";
import type { Conclusion } from "@/agents/agents";
import { splitText } from "@/lib/split-text";
import { AskMore } from "./ask-more";
import { AdviserMark, adviserInk } from "./adviser-mark";
import { Claims, type SourceLinks, TextList, countBasis } from "./claims";
import { Disclosure } from "./disclosure";

const STANCES = {
  agree: { text: "Agrees with", ink: "text-primary", icon: "M3 8.5l3.5 3.5L13 4.5" },
  partly: { text: "Partly agrees with", ink: "text-brand-ink", icon: "M3 6.2c1.7-1.6 3.3-1.6 5 0s3.3 1.6 5 0M3 10.2c1.7-1.6 3.3-1.6 5 0s3.3 1.6 5 0" },
  disagree: { text: "Disagrees with", ink: "text-destructive", icon: "M4 4l8 8M12 4l-8 8" },
};

/** The saved session behind the page. The public example has none, so nobody can ask about it. */
type Ask = { workspaceId: string; runId: string };

function AskAbout({ ask, part, about }: { ask?: Ask; part: string; about: string }) {
  return ask ? <AskMore workspaceId={ask.workspaceId} about={about} topic={{ kind: "statement", id: ask.runId, part }} /> : null;
}

const card = "min-w-0 rounded-lg border bg-card p-5 sm:p-6";

function Speaker({ id, name }: Pick<Adviser, "id" | "name">) {
  return (
    <h4 className={`flex items-center gap-3 text-lg font-semibold ${adviserInk(id)}`}>
      <AdviserMark id={id} />
      {name}
    </h4>
  );
}

function StanceIcon({ stance }: { stance: keyof typeof STANCES }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
      <path d={STANCES[stance].icon} />
    </svg>
  );
}

/** A long text shows its first sentences. The rest opens on request. */
function LongText({ text, className = "" }: { text: string; className?: string }) {
  const { start, rest } = splitText(text);
  return (
    <div className={`leading-relaxed break-words ${className}`}>
      <p className="whitespace-pre-line">{start}</p>
      {rest && (
        <Disclosure summary="Read more" className="text-sm">
          <p className="pb-1 text-base whitespace-pre-line">{rest}</p>
        </Disclosure>
      )}
    </div>
  );
}

const WEIGHT = { disagree: 0, partly: 1, agree: 2 };

/** The conflict at one glance: who answered whom, the disagreements first. Each line leads to the full reply. */
function Standoffs({ advisers, outcome }: { advisers: Adviser[]; outcome: string }) {
  const lines = advisers
    .flatMap((from) => (from.reply.said?.responses ?? []).map((r) => ({ from, to: findAdviser(advisers, r.to), toName: r.to, stance: r.stance })))
    .sort((a, b) => WEIGHT[a.stance] - WEIGHT[b.stance]);
  return (
    <section>
      <h3 className="text-xl font-semibold">Where the advisers stand</h3>
      <p className="mt-2 text-lg font-medium">{outcome}</p>
      <ul className="mt-5 divide-y border-y">
        {lines.map(({ from, to, toName, stance }, i) => (
          <li key={i}>
            <a href={`#reply-${from.id}`} className="grid items-center gap-x-4 gap-y-1 py-3 hover:bg-accent sm:grid-cols-[1fr_12rem_1fr] sm:px-3">
              <span className="flex items-center gap-2.5 font-medium"><AdviserMark id={from.id} small />{from.name}</span>
              {/* On a phone the second name continues the sentence. On a computer it has its own column. */}
              <span className="flex flex-wrap items-center gap-x-1.5 pl-9.5 sm:contents">
                <span className={`flex items-center gap-2 font-semibold sm:justify-center ${STANCES[stance].ink}`}><StanceIcon stance={stance} />{STANCES[stance].text}</span>
                <span className="flex items-center gap-2.5 font-medium">{to && <span className="hidden sm:block"><AdviserMark id={to.id} small /></span>}{to?.name ?? toName}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
/** Columns only where each one stays wide enough to read. Otherwise the turns follow each other, as they were spoken. */
const columns = (count: number) => `grid gap-4 ${count > 2 ? "xl:grid-cols-3" : "md:grid-cols-2"}`;

/** Where the debate is now. Every state comes from the steps the worker saved. */
export function DebateStages({ stages }: { stages: Stage[] }) {
  const words = { queued: "queued", running: "in progress", completed: "completed", failed: "stopped", cancelled: "cancelled" };
  return (
    <ol className="flex flex-col gap-3 sm:flex-row sm:gap-2">
      {stages.map((stage) => (
        <li key={stage.name} className="flex-1 text-sm">
          <span aria-hidden="true" className={`mb-2 hidden h-1.5 sm:block ${{ queued: "bg-secondary", running: "bg-brand", completed: "bg-primary", failed: "bg-destructive", cancelled: "bg-secondary" }[stage.status]}`} />
          <span className={stage.status === "running" ? "font-semibold" : stage.status === "completed" ? "" : "text-muted-foreground"}>{stage.name}</span>
          <span className="ml-2 text-muted-foreground sm:ml-0 sm:block">{words[stage.status]}</span>
        </li>
      ))}
    </ol>
  );
}

/** The debate in the order it happened: opening positions side by side, then the replies under the same advisers. */
export function DebateRounds({ debate, sources, ask }: { ask?: Ask; debate: Pick<Debate, "advisers"> & Partial<Pick<Debate, "critique">>; sources: SourceLinks }) {
  const { advisers, critique } = debate;
  const outcome = describeReplies(advisers);
  return (
    <div className="space-y-14">
      {outcome && <Standoffs advisers={advisers} outcome={outcome} />}
      <section>
        <h3 className="text-xl font-semibold">Opening positions</h3>
        <p className="mt-1 text-muted-foreground">Each adviser prepared a position independently.</p>
        <div className={`mt-5 ${columns(advisers.length)}`}>
          {advisers.map((a) => <Opening key={a.id} adviser={a} sources={sources} ask={ask} />)}
        </div>
      </section>
      <section>
        <h3 className="text-xl font-semibold">Responses</h3>
        <p className="mt-1 text-muted-foreground">The advisers then reviewed and responded to each other&apos;s positions.</p>
        <div className={`mt-5 ${columns(advisers.length)}`}>
          {advisers.map((a) => <Reply key={a.id} adviser={a} advisers={advisers} ask={ask} />)}
        </div>
      </section>
      {critique && (
        <section>
          <h3 className="flex items-center gap-3 text-xl font-semibold"><AdviserMark id="critic" />The Critic&apos;s review</h3>
          <p className="mt-2 text-muted-foreground">The Critic takes no position and examines the weaknesses in each argument.</p>
          {critique.said ? (
            <div className="mt-5 grid gap-x-10 gap-y-6 border-t-2 border-foreground pt-5 md:grid-cols-2">
              <TextList title="Unsupported claims" items={critique.said.unsupportedClaims} limit={3} />
              <TextList title="Contradictions" items={critique.said.contradictions} limit={3} />
              <TextList title="Unaddressed risks" items={critique.said.unaddressedRisks} limit={3} />
              <TextList title="Missing evidence" items={critique.said.evidenceGaps} limit={3} />
              <AskAbout ask={ask} part="critique:critic" about="the Critic's review" />
            </div>
          ) : (
            <div className="mt-5 border-t-2 border-foreground pt-5"><Pending turn={critique} working="Examining every position" waiting="Begins after the opening positions" /></div>
          )}
        </section>
      )}
    </div>
  );
}

function Opening({ adviser: { id, name, opening }, sources, ask }: { ask?: Ask; adviser: Adviser; sources: SourceLinks }) {
  const said = opening.said;
  const open = said ? said.risks.length + said.missingInformation.length : 0;
  // Short evidence is shown at once. Long evidence is folded, but its kinds stay readable.
  const long = said ? said.evidence.length > 2 || said.evidence.reduce((sum, c) => sum + c.text.length, 0) > 320 : false;
  return (
    <article className={card}>
      <Speaker id={id} name={name} />
      {said ? (
        <>
          <p className={`mt-4 leading-snug font-semibold text-pretty break-words ${said.recommendation.length > 140 ? "text-lg" : "text-xl"}`}>{said.recommendation}</p>
          <LongText text={said.reasoning} className="mt-3" />
          <div className="mt-5 divide-y border-y">
            {(said.options?.length ?? 0) > 0 && (
              <Disclosure summary={`Options and trade-offs (${said.options?.length})`} className="py-1.5">
                <div className="space-y-4 pt-2 pb-4 leading-relaxed break-words">
                  {said.options?.map((o, i) => (
                    <section key={i}>
                      <h5 className="font-semibold">{o.option}</h5>
                      <p className="mt-1"><span className="text-muted-foreground">Strength:</span> {o.strength}</p>
                      <p className="mt-1"><span className="text-muted-foreground">Weakness:</span> {o.weakness}</p>
                    </section>
                  ))}
                  {said.tradeOff && <section><h5 className="font-semibold">Trade-off of this position</h5><p className="mt-1">{said.tradeOff}</p></section>}
                </div>
              </Disclosure>
            )}
            {said.evidence.length > 0 && (
              <Disclosure open={!long} summary={<>Based on {countBasis(said.evidence)}</>} className="py-1.5">
                <div className="pb-4"><Claims items={said.evidence} sources={sources} /></div>
              </Disclosure>
            )}
            {open > 0 && (
              <Disclosure summary={`Risks and missing information (${open})`} className="py-1.5">
                <div className="space-y-4 pt-2 pb-4">
                  <TextList title="Risks" items={said.risks} />
                  <TextList title="Missing information" items={said.missingInformation} />
                </div>
              </Disclosure>
            )}
            {(said.wouldChangePosition?.length ?? 0) > 0 && (
              <Disclosure summary="What would change this position" className="py-1.5">
                <ul className="list-disc space-y-1.5 pt-1 pb-4 pl-5 leading-relaxed">
                  {said.wouldChangePosition?.map((text, i) => <li key={i} className="break-words">{text}</li>)}
                </ul>
              </Disclosure>
            )}
          </div>
          <div className="mt-3"><AskAbout ask={ask} part={`position:${id}`} about={`the position of the ${name}`} /></div>
        </>
      ) : (
        <Pending turn={opening} working="Preparing an opening position" waiting="Not started" />
      )}
    </article>
  );
}

function Reply({ adviser, advisers, ask }: { ask?: Ask; adviser: Adviser; advisers: Adviser[] }) {
  const { id, name, opening, reply } = adviser;
  const said = reply.said;
  if (!said) {
    return (
      <article className={card}>
        <Speaker id={id} name={name} />
        <Pending turn={reply} working="Reviewing the other positions" waiting="Responds after the opening positions" />
      </article>
    );
  }
  const responses = [...said.responses].sort((a, b) => WEIGHT[a.stance] - WEIGHT[b.stance]);
  return (
    <article id={`reply-${id}`} className={`${card} flex scroll-mt-20 flex-col`}>
      <Speaker id={id} name={name} />
      <ul className="mt-5 mb-6 space-y-5">
        {responses.map((response, i) => {
          const other = findAdviser(advisers, response.to);
          return (
            <li key={i} className={response.stance === "disagree" ? "-mx-5 border-l-4 border-destructive bg-destructive/6 py-4 pr-5 pl-4 sm:-mx-6 sm:pr-6 sm:pl-5" : ""}>
              <p className={`flex items-center gap-2 font-semibold ${STANCES[response.stance].ink}`}>
                <StanceIcon stance={response.stance} />
                <span>{STANCES[response.stance].text} the {other?.name ?? response.to}</span>
              </p>
              {other && other !== adviser && other.opening.said && (
                <p className="mt-1 line-clamp-2 text-sm break-words text-muted-foreground">In response to: “{other.opening.said.recommendation}”</p>
              )}
              <LongText text={response.comment} className="mt-2" />
              {response.weakestPoint && <p className="mt-2 leading-relaxed break-words"><span className="font-semibold">Weakest point:</span> {response.weakestPoint}</p>}
            </li>
          );
        })}
      </ul>
      <div className={`-mx-5 mt-auto -mb-5 rounded-b-lg border-t px-5 py-4 sm:-mx-6 sm:-mb-6 sm:px-6 ${said.changedMind ? "border-t-4 border-t-brand" : ""}`}>
        <p className="font-semibold">{said.changedMind ? "Position revised" : "Position maintained"}</p>
        <dl className="mt-2 space-y-2">
          {said.changedMind && opening.said && (
            <div>
              <dt className="text-sm text-muted-foreground">Initial position</dt>
              <dd className="break-words text-muted-foreground">{opening.said.recommendation}</dd>
            </div>
          )}
          <div>
            <dt className="text-sm text-muted-foreground">{said.changedMind ? "Revised position" : "Final position"}</dt>
            <dd className="font-medium break-words">{said.finalRecommendation}</dd>
          </div>
        </dl>
        <div className="mt-2"><AskAbout ask={ask} part={`review:${id}`} about={`the response of the ${name}`} /></div>
      </div>
    </article>
  );
}

/** What an agent that has not finished is doing right now. */
function Pending({ turn, working, waiting }: { turn: Turn<unknown>; working: string; waiting: string }) {
  if (turn.status === "running") {
    return (
      <p className="mt-2 flex items-start gap-2.5">
        <span aria-hidden="true" className="mt-2 size-2.5 shrink-0 animate-pulse rounded-full bg-brand motion-reduce:animate-none" />
        <span>
          {working}
          {turn.startedAt && <span className="block text-sm text-muted-foreground">for {secondsSince(turn.startedAt)} seconds</span>}
        </span>
      </p>
    );
  }
  if (turn.status === "failed") return <p className="mt-2 text-destructive">{turn.error ?? "This step could not be completed."}</p>;
  return <p className="mt-2 text-muted-foreground">{turn.status === "cancelled" ? "Did not take part because the session stopped" : waiting}</p>;
}

/** The team's answer, standing on the same base stone as the logo. */
export function Recommendation({ conclusion }: { conclusion: Pick<Conclusion, "recommendation" | "summary" | "justification" | "disagreements" | "evidenceNeeded"> }) {
  return (
    <div>
      <div className="rounded-t-lg border-b-8 border-brand bg-primary p-6 text-primary-foreground sm:p-8">
        <h3 className="font-medium text-white/85">The team recommends</h3>
        <p className={`mt-2 leading-snug font-semibold text-pretty break-words ${conclusion.recommendation.length > 140 ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl sm:leading-tight"}`}>{conclusion.recommendation}</p>
        <p className="mt-4 max-w-prose leading-relaxed break-words whitespace-pre-line text-white/90">{conclusion.summary}</p>
      </div>
      {conclusion.justification && (
        <section className="mt-6 max-w-prose">
          <h3 className="font-semibold">Why this recommendation</h3>
          <p className="mt-2 leading-relaxed break-words whitespace-pre-line">{conclusion.justification}</p>
        </section>
      )}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <TextList title="Unresolved disagreements" items={conclusion.disagreements} limit={3} />
        <TextList title="Verify before committing" items={conclusion.evidenceNeeded} limit={3} />
      </div>
    </div>
  );
}
