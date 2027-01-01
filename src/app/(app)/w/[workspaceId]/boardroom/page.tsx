import type { Metadata } from "next";
import Link from "next/link";
import { ADVISERS, AGENTS } from "@/agents/agents";
import { loadWorkspace } from "@/lib/load-workspace";
import { PageTitle } from "@/components/page-title";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format-date";
import { CHOICES, DecisionModel } from "@/models/decision";
import { OPEN_STATUSES, RUN_STATUSES, RunModel } from "@/models/run";
import { QuestionForm } from "./question-form";

export const metadata: Metadata = { title: "Boardroom" };

export default async function BoardroomPage({ params, searchParams }: { params: Promise<{ workspaceId: string }>; searchParams: Promise<{ question?: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const { question = "" } = await searchParams;
  const filter = { workspaceId: workspace._id };
  const sessions = await RunModel.find({ ...filter, kind: "boardroom" }).sort({ createdAt: -1 }).limit(50);
  const decisions = new Map((await DecisionModel.find(filter)).map((d) => [String(d.runId), d.choice]));
  const open = sessions.find((s) => OPEN_STATUSES.includes(s.status));
  const previous = sessions.filter((s) => s !== open);
  return (
    <div className="max-w-3xl space-y-12">
      <PageTitle title="Boardroom">Two or three advisers present independent positions and respond to each other while the Critic examines their reasoning. The final decision is yours.</PageTitle>
      {open ? (
        <section className="rounded-t-lg border-b-8 border-brand bg-panel p-6 text-white sm:p-8">
          <h2 className="font-medium text-white/85">{open.status === "awaiting_approval" ? "The debate is complete and awaits your decision" : "Debate in progress"}</h2>
          <p className="mt-2 text-2xl leading-snug font-semibold text-pretty break-words">{open.input.question}</p>
          <Button asChild variant="secondary" size="lg" className="mt-6">
            <Link href={`/w/${workspace.id}/boardroom/${open.id}`}>{open.status === "awaiting_approval" ? "Review and decide" : "View debate"}</Link>
          </Button>
        </section>
      ) : (
        <QuestionForm key={question} workspaceId={workspace.id} initial={question.slice(0, 500)} advisers={ADVISERS.map((id) => [id, AGENTS[id].name])} />
      )}
      {previous.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Previous debates</h2>
          <ul className="mt-3 divide-y border-y">
            {previous.map((session) => {
              const choice = decisions.get(session.id);
              return (
                <li key={session.id}>
                  <Link href={`/w/${workspace.id}/boardroom/${session.id}`} className="block py-4 hover:bg-accent sm:px-3">
                    <span className="font-medium break-words">{session.input.question}</span>
                    <span className={`block text-sm ${choice === "deferred" ? "font-medium text-primary" : "text-muted-foreground"}`}>
                      {formatDate(session.createdAt)}, {choice ? CHOICES[choice] : RUN_STATUSES[session.status]}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
