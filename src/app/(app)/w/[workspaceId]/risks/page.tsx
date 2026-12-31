import type { Metadata } from "next";
import { AGENTS } from "@/agents/agents";
import { Claims } from "@/components/claims";
import { Disclosure } from "@/components/disclosure";
import { Level } from "@/components/level";
import { PageTitle } from "@/components/page-title";
import { loadWorkspace } from "@/lib/load-workspace";
import { sourceLinks } from "@/lib/source-links";
import { ReportModel } from "@/models/report";
import { RiskModel, SEVERITIES } from "@/models/risk";
import { RiskStatus } from "./risk-status";

export const metadata: Metadata = { title: "Risks" };

export default async function RisksPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const filter = { workspaceId: workspace._id };
  const risks = await RiskModel.find(filter).sort({ createdAt: -1 });
  risks.sort((a, b) => Number(a.status !== "open") - Number(b.status !== "open") || SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity));
  const reports = await ReportModel.find({ ...filter, status: "approved" });
  const assumptions = reports
    .map((r) => ({ agent: r.agent, items: Object.values(r.content.sections).flat().filter((c) => c.basis === "assumption") }))
    .filter((group) => group.items.length > 0);
  const sources = await sourceLinks(workspace._id);
  const open = risks.filter((r) => r.status === "open");
  const settled = risks.filter((r) => r.status !== "open");
  const list = (part: typeof risks) => (
    <ul className="divide-y">
      {part.map((risk) => (
        <li key={risk.id} className="grid gap-x-8 gap-y-4 py-6 sm:grid-cols-[minmax(0,1fr)_10rem]">
          <div className="min-w-0">
            <Level level={risk.severity} noun="risk" />
            <h3 className="mt-1.5 text-lg leading-snug font-semibold break-words">{risk.title}</h3>
            <p className="mt-1.5 leading-relaxed break-words text-muted-foreground">{risk.description}</p>
            <p className="mt-3 border-l-4 border-primary pl-4 leading-relaxed break-words"><span className="block text-sm font-semibold text-primary">What to do</span>{risk.mitigation}</p>
          </div>
          <RiskStatus url={`/api/v1/workspaces/${workspace.id}/risks/${risk.id}`} title={risk.title} status={risk.status} />
        </li>
      ))}
    </ul>
  );
  const counts = SEVERITIES.map((s) => [open.filter((r) => r.severity === s).length, s] as const).filter(([n]) => n > 0).map(([n, s]) => `${n} ${s}`).join(", ");
  return (
    <div className="max-w-4xl space-y-14">
      <PageTitle title="Risks">
        {risks.length === 0
          ? "No risks yet. The Critic finds them while planning, and they appear here after you approve the plan."
          : open.length === 0 ? "No open risks. You have dealt with or accepted all of them." : `Still open: ${counts}. Choose "Dealt with" when you have done something about a risk.`}
      </PageTitle>
      {risks.length > 0 && (
        <section aria-label="Risks">
          {open.length > 0 && <div className="border-t-2 border-foreground/80">{list(open)}</div>}
          {settled.length > 0 && <Disclosure summary={`Dealt with or accepted (${settled.length})`} className="border-y">{list(settled)}</Disclosure>}
        </section>
      )}
      {assumptions.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Assumptions in your plan</h2>
          <p className="mt-1 text-muted-foreground">Nobody has checked these yet. When you learn the truth, add it under New information.</p>
          <div className="mt-4 divide-y border-y">
            {assumptions.map(({ agent, items }) => (
              <Disclosure key={agent} summary={<>{AGENTS[agent].report} <span className="font-normal text-muted-foreground">{items.length}</span></>} className="py-1.5">
                <div className="pb-5"><Claims items={items} sources={sources} /></div>
              </Disclosure>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
