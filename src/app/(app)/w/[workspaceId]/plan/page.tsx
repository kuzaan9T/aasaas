import type { Metadata } from "next";
import Link from "next/link";
import { AGENTS, AGENT_IDS, type AgentId, type ReportContent } from "@/agents/agents";
import { describeFinance } from "@/agents/context";
import { ActionButton } from "@/components/action-button";
import { Claims, TextList } from "@/components/claims";
import { PageTitle } from "@/components/page-title";
import { RunProgress } from "@/components/run-progress";
import { loadWorkspace } from "@/lib/load-workspace";
import { formatMoney } from "@/lib/money";
import { formatDate, sourceLinks } from "@/lib/source-links";
import { ReportModel } from "@/models/report";
import { RunModel } from "@/models/run";
import { QuestionsForm } from "./questions-form";

export const metadata: Metadata = { title: "Plan" };

const STATUS = { draft: "Draft, not approved yet", approved: "Current", superseded: "Older version", rejected: "Rejected" };

type Props = { params: Promise<{ workspaceId: string }>; searchParams: Promise<{ agent?: string; version?: string }> };

export default async function PlanPage({ params, searchParams }: Props) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const query = await searchParams;
  const base = `/w/${workspace.id}/plan`;
  const api = `/api/v1/workspaces/${workspace.id}/runs`;

  const run = await RunModel.findOne({ workspaceId: workspace._id, kind: { $in: ["plan", "update"] } }).sort({ createdAt: -1 });
  const reports = await ReportModel.find({ workspaceId: workspace._id }).sort({ version: -1 });
  const written = AGENT_IDS.filter((id) => reports.some((r) => r.agent === id));
  const selected = written.find((id) => id === query.agent) ?? (written.includes("project_manager") ? "project_manager" : written[0]);
  const versions = reports.filter((r) => r.agent === selected);
  const report =
    versions.find((r) => String(r.version) === query.version) ??
    versions.find((r) => r.status === "draft") ??
    versions.find((r) => r.status === "approved") ??
    versions[0];
  const open = run && !["completed", "cancelled"].includes(run.status);
  const hasPlan = reports.some((r) => r.status === "approved");

  return (
    <div className="space-y-8">
      <PageTitle title="Plan" />
      {!open && (
        <section className="rounded-md border bg-card p-5">
          <p>
            {hasPlan
              ? "The team can plan everything again from the start. For one new fact, use New information instead: it is faster and updates only what changed."
              : "Seven specialists will research your market, plan the business and challenge each other's work. This takes about two minutes. Nothing becomes part of your plan until you approve it."}
          </p>
          <div className="mt-4">
            <ActionButton url={api} label={hasPlan ? "Plan again" : "Start planning"} busyLabel="Starting..." variant={hasPlan ? "outline" : "default"} />
          </div>
        </section>
      )}
      {run?.status === "awaiting_information" && <QuestionsForm url={`${api}/${run.id}`} questions={run.questions} />}
      {run?.status === "awaiting_approval" && (
        <section className="rounded-lg border-2 border-primary bg-card p-5 sm:p-6">
          <h2 className="text-lg font-semibold">{run.kind === "update" ? "Your plan has a proposed update" : "Your plan is ready for review"}</h2>
          <p className="mt-1">
            Read the drafts below. When you approve, they become your current plan, the figures are saved and the proposed
            tasks are created.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <ActionButton url={`${api}/${run.id}`} body={{ action: "approve" }} label="Approve" />
            <ActionButton url={`${api}/${run.id}`} body={{ action: "reject" }} label="Reject" variant="outline" />
          </div>
        </section>
      )}
      {open && run.status !== "awaiting_approval" && <RunProgress run={run} />}

      {report && selected && (
        <div className="grid gap-8 lg:grid-cols-[13rem_1fr]">
          <nav aria-label="Reports" className="flex flex-wrap gap-1 lg:flex-col">
            {written.map((id) => (
              <Link
                key={id}
                href={`${base}?agent=${id}`}
                aria-current={id === selected ? "page" : undefined}
                className="rounded-md px-2 py-1.5 text-sm whitespace-nowrap text-muted-foreground aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-foreground"
              >
                {AGENTS[id].report}
              </Link>
            ))}
          </nav>
          <article className="min-w-0 space-y-8">
            <header>
              <h2 className="text-2xl font-semibold tracking-tight">{AGENTS[selected].report}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                By the {AGENTS[selected].name}, version {report.version}, {formatDate(report.createdAt)}. {STATUS[report.status]}.
              </p>
              {versions.length > 1 && (
                <p className="mt-1 text-sm">
                  Versions:{" "}
                  {versions.map((v) => (
                    <Link
                      key={v.id}
                      href={`${base}?agent=${selected}&version=${v.version}`}
                      className={`mr-2 ${v.id === report.id ? "font-semibold" : "text-primary underline"}`}
                    >
                      {v.version}
                    </Link>
                  ))}
                </p>
              )}
            </header>
            <ReportBody agent={selected} content={report.content} currency={workspace.currency} sources={await sourceLinks(workspace._id)} />
          </article>
        </div>
      )}
    </div>
  );
}

function ReportBody({ agent, content, currency, sources }: {
  agent: AgentId;
  content: ReportContent;
  currency: string;
  sources: Awaited<ReturnType<typeof sourceLinks>>;
}) {
  const finance = content.finance && describeFinance(content.finance, (cents) => formatMoney(cents, currency));
  return (
    <>
      {content.changes.length > 0 && (
        <div className="rounded-md bg-accent p-4">
          <TextList title="What changed in this version" items={content.changes} />
        </div>
      )}
      <p className="text-lg leading-relaxed">{content.summary}</p>
      {finance && (
        <section>
          <h3 className="font-semibold">Proposed figures</h3>
          <p className="mt-1 text-sm text-muted-foreground">Results are calculated by the app from the amounts below. They are estimates, not promises.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>One sale is: {finance.oneSaleIs}, for {finance.price}</li>
            <li>Break-even: {finance.breakEven}</li>
            {Object.entries(finance.scenarios).map(([name, text]) => (
              <li key={name}>{name}: {text}</li>
            ))}
            {finance.costs.map((cost, i) => <li key={i}>{cost}</li>)}
          </ul>
        </section>
      )}
      {Object.entries(AGENTS[agent].sections).map(([key, label]) => (
        <section key={key}>
          <h3 className="text-lg font-semibold">{label}</h3>
          <Claims items={content.sections[key] ?? []} sources={sources} limit={4} />
        </section>
      ))}
      {content.risks && <TextList title="Risks to add" items={content.risks.map((r) => `${r.title} (${r.severity}): ${r.description} What to do: ${r.mitigation}`)} />}
      {content.tasks && <TextList title="Proposed tasks" items={content.tasks.map((t) => `${t.title} (${t.milestone}). ${t.description}`)} />}
      <TextList title="Still missing" items={content.missingInformation} />
    </>
  );
}
