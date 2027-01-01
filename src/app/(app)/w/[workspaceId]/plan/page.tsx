import type { Metadata } from "next";
import Link from "next/link";
import { AGENTS, AGENT_IDS, type AgentId, type ReportContent } from "@/agents/agents";
import { describeFinance } from "@/agents/context";
import { ActionButton } from "@/components/action-button";
import { AskMore } from "@/components/ask-more";
import { Disclosure } from "@/components/disclosure";
import { Claims, TextList } from "@/components/claims";
import { PageTitle } from "@/components/page-title";
import { RunProgress } from "@/components/run-progress";
import { loadWorkspace } from "@/lib/load-workspace";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/format-date";
import { sourceLinks } from "@/lib/source-links";
import { ReportModel } from "@/models/report";
import { RunModel } from "@/models/run";
import { QuestionsForm } from "./questions-form";

export const metadata: Metadata = { title: "Business Plan" };

const STATUS = { draft: "Draft, awaiting approval", approved: "Current", superseded: "Previous version", rejected: "Rejected" };

type Props = { params: Promise<{ workspaceId: string }>; searchParams: Promise<{ agent?: string; version?: string; report?: string }> };

export default async function PlanPage({ params, searchParams }: Props) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const query = await searchParams;
  const base = `/w/${workspace.id}/plan`;
  const api = `/api/v1/workspaces/${workspace.id}/runs`;

  const run = await RunModel.findOne({ workspaceId: workspace._id, kind: { $in: ["plan", "update"] } }).sort({ createdAt: -1 });
  const reports = await ReportModel.find({ workspaceId: workspace._id }).sort({ version: -1 });
  // The summary of the Project Manager comes first, then the reports behind it.
  const written = (["project_manager", ...AGENT_IDS.filter((id) => id !== "project_manager")] as AgentId[]).filter((id) => reports.some((r) => r.agent === id));
  const linked = reports.find((r) => r.id === query.report);
  const selected = linked?.agent ?? written.find((id) => id === query.agent) ?? (written.includes("project_manager") ? "project_manager" : written[0]);
  const versions = reports.filter((r) => r.agent === selected);
  const report =
    linked ??
    versions.find((r) => String(r.version) === query.version) ??
    versions.find((r) => r.status === "draft") ??
    versions.find((r) => r.status === "approved") ??
    versions[0];
  const open = run && !["completed", "cancelled"].includes(run.status);
  const hasPlan = reports.some((r) => r.status === "approved");

  const menu = (
    <ul className="space-y-0.5">
      {written.map((id) => (
        <li key={id}>
          <Link
            href={`${base}?agent=${id}`}
            aria-current={id === selected ? "page" : undefined}
            className="flex min-h-11 items-center rounded-md px-3 text-[0.9375rem] text-muted-foreground hover:bg-accent aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-foreground lg:min-h-10"
          >
            {AGENTS[id].report}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-8">
      <PageTitle title="Business Plan">{hasPlan ? "Start with the summary. Open a part to read more." : "Your plan, written by seven AI specialists and approved by you."}</PageTitle>
      {!open && !hasPlan && (
        <section className="rounded-lg bg-muted p-5 sm:p-6">
          <p>Seven AI specialists will research your market, prepare your plan and challenge each other&apos;s work. This usually takes about two minutes. Nothing is added to your plan without your approval.</p>
          <div className="mt-4">
            <ActionButton url={api} label="Start planning" busyLabel="Starting…" />
          </div>
        </section>
      )}
      {run?.status === "awaiting_information" && <QuestionsForm url={`${api}/${run.id}`} questions={run.questions} />}
      {run?.status === "awaiting_approval" && (
        <section className="rounded-lg border-2 border-primary bg-card p-5 sm:p-6">
          <h2 className="text-lg font-semibold">{run.kind === "update" ? "Your plan update is ready for review" : "Your plan is ready for review"}</h2>
          <p className="mt-1">
            Review the draft reports below. If you approve them, they become your current plan, the figures are saved and the proposed tasks are created.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <ActionButton url={`${api}/${run.id}`} body={{ action: "approve" }} label="Approve" busyLabel="Approving…" />
            <ActionButton url={`${api}/${run.id}`} body={{ action: "reject" }} label="Reject" variant="outline" />
          </div>
        </section>
      )}
      {open && run.status !== "awaiting_approval" && <RunProgress run={run} />}

      {report && selected && (
        <div className="grid gap-8 lg:grid-cols-[13rem_1fr]">
          {/* On a phone the other reports open on request, so the page begins with the report itself. */}
          <Disclosure key={selected} summary="Choose another report" className="lg:hidden">{menu}</Disclosure>
          <nav aria-label="Reports" className="hidden lg:block">{menu}</nav>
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
            <ReportBody workspaceId={workspace.id} reportId={report.id} agent={selected} content={report.content} currency={workspace.currency} sources={await sourceLinks(workspace._id)} />
          </article>
        </div>
      )}
      {/* At the end, far away from "Approve": a new plan is paid AI work. */}
      {!open && hasPlan && (
        <section className="border-t pt-8">
          <h2 className="text-lg font-semibold">Start again with a new plan</h2>
          <p className="mt-1">All seven specialists research and write again. To add a single fact, such as a new price, use <Link href={`/w/${workspace.id}/updates`} className="font-medium text-primary underline">Updates and documents</Link> instead: only the affected reports are revised.</p>
          <div className="mt-4">
            <ActionButton
              url={api}
              label="Create a new version"
              busyLabel="Starting…"
              variant="outline"
              confirm={{ title: "Create a complete new version?", text: "All seven specialists work again. This counts as one plan towards your daily limit and takes about two minutes. Your current plan stays until you approve the new one.", go: "Create new version" }}
            />
          </div>
        </section>
      )}
    </div>
  );
}

function ReportBody({ workspaceId, reportId, agent, content, currency, sources }: {
  workspaceId: string;
  reportId: string;
  agent: AgentId;
  content: ReportContent;
  currency: string;
  sources: Awaited<ReturnType<typeof sourceLinks>>;
}) {
  const finance = content.finance && describeFinance(content.finance, (cents) => formatMoney(cents, currency));
  return (
    <>
      {content.changes.length > 0 && (
        <div className="rounded-lg bg-muted p-4">
          <TextList title="What changed in this version" items={content.changes} />
        </div>
      )}
      <div>
        <p className="text-lg leading-relaxed">{content.summary}</p>
        <AskMore workspaceId={workspaceId} about={AGENTS[agent].report} topic={{ kind: "report", id: reportId, part: "" }} className="mt-2" />
      </div>
      {finance && (
        <section>
          <h3 className="font-semibold">Proposed figures</h3>
          <p className="mt-1 text-sm text-muted-foreground">These results are calculated from the amounts below. They are estimates, and actual results may differ.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Product or service: {finance.oneSaleIs}, at {finance.price}</li>
            <li>Break-even: {finance.breakEven}</li>
            {Object.entries(finance.scenarios).map(([name, text]) => (
              <li key={name}>{name}: {text}</li>
            ))}
            {finance.costs.map((cost, i) => <li key={i}>{cost}</li>)}
          </ul>
        </section>
      )}
      <div className="divide-y border-y">
        {Object.entries(AGENTS[agent].sections).map(([key, label], i) => {
          const items = content.sections[key] ?? [];
          return items.length > 0 && (
            <Disclosure key={key} open={i === 0} summary={<h3 className="text-lg font-semibold text-foreground">{label}</h3>} className="py-2">
              <div className="pb-5">
                <Claims items={items} sources={sources} limit={4} />
                <AskMore workspaceId={workspaceId} about={label} topic={{ kind: "report", id: reportId, part: key }} className="mt-3" />
              </div>
            </Disclosure>
          );
        })}
        {content.risks && content.risks.length > 0 && <Part title={`Identified risks (${content.risks.length})`} items={content.risks.map((r) => `${r.title} (${r.severity}): ${r.description} Recommended action: ${r.mitigation}`)} />}
        {content.tasks && content.tasks.length > 0 && <Part title={`Proposed tasks (${content.tasks.length})`} items={content.tasks.map((t) => `${t.title} (${t.milestone}). ${t.description}`)} />}
        {content.missingInformation.length > 0 && <Part title={`Missing information (${content.missingInformation.length})`} items={content.missingInformation} />}
      </div>
    </>
  );
}

function Part({ title, items }: { title: string; items: string[] }) {
  return (
    <Disclosure summary={<h3 className="text-lg font-semibold text-foreground">{title}</h3>} className="py-2">
      <ul className="list-disc space-y-1.5 pb-5 pl-5 leading-relaxed">{items.map((text, i) => <li key={i} className="break-words">{text}</li>)}</ul>
    </Disclosure>
  );
}
