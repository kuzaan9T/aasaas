import { type Adviser, type Debate, type Stage, type Turn, describeReplies, findAdviser, secondsSince } from "@/lib/debate";
import type { Conclusion } from "@/agents/agents";
import { Claims, type SourceLinks, TextList } from "./claims";

const STANCES = {
  agree: { text: "Agrees with", ink: "text-primary", icon: "M3 8.5l3.5 3.5L13 4.5" },
  partly: { text: "Partly agrees with", ink: "text-brand-ink", icon: "M3 6.2c1.7-1.6 3.3-1.6 5 0s3.3 1.6 5 0M3 10.2c1.7-1.6 3.3-1.6 5 0s3.3 1.6 5 0" },
  disagree: { text: "Disagrees with", ink: "text-destructive", icon: "M4 4l8 8M12 4l-8 8" },
};

const card = "min-w-0 rounded-lg border bg-card p-5 sm:p-6";
/** Columns only where each one stays wide enough to read. Otherwise the turns follow each other, as they were spoken. */
const columns = (count: number) => `grid gap-4 ${count > 2 ? "xl:grid-cols-3" : "md:grid-cols-2"}`;

/** Where the debate is now. Every state comes from the steps the worker saved. */
export function DebateStages({ stages }: { stages: Stage[] }) {
  const words = { queued: "waiting", running: "in progress", completed: "done", failed: "stopped", cancelled: "not run" };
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
export function DebateRounds({ debate, sources }: { debate: Pick<Debate, "advisers"> & Partial<Pick<Debate, "critique">>; sources: SourceLinks }) {
  const { advisers, critique } = debate;
  const outcome = describeReplies(advisers);
  return (
    <div className="space-y-12">
      <section>
        <h3 className="text-xl font-semibold">Opening positions</h3>
        <p className="mt-1 text-muted-foreground">Each adviser answered alone, without seeing the others.</p>
        <div className={`mt-5 ${columns(advisers.length)}`}>
          {advisers.map((a) => <Opening key={a.id} adviser={a} sources={sources} />)}
        </div>
      </section>
      <section>
        <h3 className="text-xl font-semibold">Replies</h3>
        <p className={outcome ? "mt-2 text-lg font-medium" : "mt-1 text-muted-foreground"}>{outcome ?? "Then they read each other's positions and answer."}</p>
        <div className={`mt-5 ${columns(advisers.length)}`}>
          {advisers.map((a) => <Reply key={a.id} adviser={a} advisers={advisers} />)}
        </div>
      </section>
      {critique && (
        <section>
          <h3 className="text-xl font-semibold">The Critic&apos;s objections</h3>
          <p className="mt-1 text-muted-foreground">The Critic takes no side and looks for weak points in every position.</p>
          {critique.said ? (
            <div className="mt-5 grid gap-x-10 gap-y-6 border-t-2 border-foreground pt-5 md:grid-cols-2">
              <TextList title="Claims without support" items={critique.said.unsupportedClaims} />
              <TextList title="Contradictions" items={critique.said.contradictions} />
              <TextList title="Risks nobody addressed" items={critique.said.unaddressedRisks} />
              <TextList title="Missing evidence" items={critique.said.evidenceGaps} />
            </div>
          ) : (
            <div className="mt-5 border-t-2 border-foreground pt-5"><Pending turn={critique} working="Checking every position" waiting="Starts after the opening positions" /></div>
          )}
        </section>
      )}
    </div>
  );
}

function Opening({ adviser: { name, opening }, sources }: { adviser: Adviser; sources: SourceLinks }) {
  const said = opening.said;
  const open = said ? said.risks.length + said.missingInformation.length : 0;
  return (
    <article className={card}>
      <h4 className="font-semibold text-primary">{name}</h4>
      {said ? (
        <>
          <p className="mt-2 text-xl leading-snug font-semibold text-pretty break-words">{said.recommendation}</p>
          <p className="mt-3 leading-relaxed break-words">{said.reasoning}</p>
          {said.evidence.length > 0 && (
            <div className="mt-5">
              <h5 className="text-sm font-semibold">Based on</h5>
              <Claims items={said.evidence} sources={sources} />
            </div>
          )}
          {open > 0 && (
            <details className="mt-5 border-t pt-3">
              <summary className="cursor-pointer py-1 text-sm font-medium">Risks and missing information ({open})</summary>
              <div className="mt-3 space-y-4">
                <TextList title="Risks" items={said.risks} />
                <TextList title="Missing information" items={said.missingInformation} />
              </div>
            </details>
          )}
        </>
      ) : (
        <Pending turn={opening} working="Writing an opening position" waiting="Has not started yet" />
      )}
    </article>
  );
}

function Reply({ adviser, advisers }: { adviser: Adviser; advisers: Adviser[] }) {
  const { name, opening, reply } = adviser;
  const said = reply.said;
  if (!said) {
    return (
      <article className={card}>
        <h4 className="font-semibold text-primary">{name}</h4>
        <Pending turn={reply} working="Reading the others and answering" waiting="Answers after the opening positions" />
      </article>
    );
  }
  return (
    <article className={`${card} flex flex-col`}>
      <h4 className="font-semibold text-primary">{name}</h4>
      <ul className="mt-3 mb-6 space-y-5">
        {said.responses.map((response, i) => {
          const stance = STANCES[response.stance];
          const other = findAdviser(advisers, response.to);
          return (
            <li key={i}>
              <p className={`flex items-start gap-1.5 font-semibold ${stance.ink}`}>
                <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-1 size-4 shrink-0 fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={stance.icon} />
                </svg>
                <span>{stance.text} the {other?.name ?? response.to}</span>
              </p>
              {other && other !== adviser && other.opening.said && (
                <p className="mt-1 text-sm break-words text-muted-foreground">who said: “{other.opening.said.recommendation}”</p>
              )}
              <p className="mt-2 leading-relaxed break-words">{response.comment}</p>
            </li>
          );
        })}
      </ul>
      <div className={`-mx-5 mt-auto -mb-5 rounded-b-lg border-t px-5 py-4 sm:-mx-6 sm:-mb-6 sm:px-6 ${said.changedMind ? "border-t-4 border-t-brand" : ""}`}>
        <p className="font-semibold">{said.changedMind ? "Changed position" : "Kept their position"}</p>
        <dl className="mt-2 space-y-2">
          {said.changedMind && opening.said && (
            <div>
              <dt className="text-sm text-muted-foreground">Before</dt>
              <dd className="break-words text-muted-foreground">{opening.said.recommendation}</dd>
            </div>
          )}
          <div>
            <dt className="text-sm text-muted-foreground">{said.changedMind ? "Now" : "In the end"}</dt>
            <dd className="font-medium break-words">{said.finalRecommendation}</dd>
          </div>
        </dl>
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
  if (turn.status === "failed") return <p className="mt-2 text-destructive">{turn.error ?? "This step stopped."}</p>;
  return <p className="mt-2 text-muted-foreground">{turn.status === "cancelled" ? "Did not take part, because the session stopped" : waiting}</p>;
}

/** The team's answer, standing on the same base stone as the logo. */
export function Recommendation({ conclusion }: { conclusion: Pick<Conclusion, "recommendation" | "summary" | "disagreements" | "evidenceNeeded"> }) {
  return (
    <div>
      <div className="rounded-t-lg border-b-8 border-brand bg-primary p-6 text-primary-foreground sm:p-8">
        <h3 className="font-medium text-white/85">The team recommends</h3>
        <p className="mt-2 text-2xl leading-snug font-semibold text-pretty break-words sm:text-3xl sm:leading-tight">{conclusion.recommendation}</p>
        <p className="mt-4 max-w-prose leading-relaxed break-words text-white/90">{conclusion.summary}</p>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <TextList title="Where the advisers still disagree" items={conclusion.disagreements} />
        <TextList title="Check this before you commit" items={conclusion.evidenceNeeded} />
      </div>
    </div>
  );
}
