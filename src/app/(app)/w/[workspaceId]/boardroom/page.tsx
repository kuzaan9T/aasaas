import type { Metadata } from "next";
import Link from "next/link";
import { loadWorkspace } from "@/lib/load-workspace";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/source-links";
import { CHOICES, DecisionModel } from "@/models/decision";
import { OPEN_STATUSES, RUN_STATUSES, RunModel } from "@/models/run";
import { QuestionForm } from "./question-form";

export const metadata: Metadata = { title: "Boardroom" };

export default async function BoardroomPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const filter = { workspaceId: workspace._id };
  const sessions = await RunModel.find({ ...filter, kind: "boardroom" }).sort({ createdAt: -1 }).limit(50);
  const decisions = new Map((await DecisionModel.find(filter)).map((d) => [String(d.runId), d.choice]));
  const open = sessions.find((s) => OPEN_STATUSES.includes(s.status));
  return (
    <div className="max-w-2xl space-y-10">
      {open ? (
        <section className="rounded-t-lg border-b-8 border-brand bg-primary p-6 text-primary-foreground sm:p-8">
          <h2 className="font-medium text-white/85">{open.status === "awaiting_approval" ? "The advisers are done. Your decision is next." : "The advisers are at work"}</h2>
          <p className="mt-2 text-2xl leading-snug font-semibold text-pretty break-words">{open.input.question}</p>
          <Button asChild variant="secondary" size="lg" className="mt-6">
            <Link href={`/w/${workspace.id}/boardroom/${open.id}`}>{open.status === "awaiting_approval" ? "Read the debate and decide" : "Watch the debate"}</Link>
          </Button>
        </section>
      ) : (
        <QuestionForm workspaceId={workspace.id} />
      )}
      {sessions.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">All sessions</h2>
          <ul className="mt-3 divide-y rounded-md border bg-card">
            {sessions.map((session) => {
              const choice = decisions.get(session.id);
              return (
                <li key={session.id}>
                  <Link href={`/w/${workspace.id}/boardroom/${session.id}`} className="block px-4 py-3 hover:bg-muted">
                    <span className="font-medium break-words">{session.input.question}</span>
                    <span className="block text-sm text-muted-foreground">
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
