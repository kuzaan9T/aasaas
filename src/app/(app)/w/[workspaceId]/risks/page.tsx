import type { Metadata } from "next";
import { AGENTS } from "@/agents/agents";
import { AskMore } from "@/components/ask-more";
import { Claims } from "@/components/claims";
import { Disclosure } from "@/components/disclosure";
import { Level } from "@/components/level";
import { PageTitle } from "@/components/page-title";
import { Tabs } from "@/components/tabs";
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
            <p className="mt-3 border-l-2 border-brand pl-4 leading-relaxed break-words"><span className="block text-sm font-semibold">Recommended action</span>{risk.mitigation}</p>
            <AskMore workspaceId={workspace.id} about={risk.title} topic={{ kind: "risk", id: risk.id, part: "" }} className="mt-3" />
          </div>
          <RiskStatus url={`/api/v1/workspaces/${workspace.id}/risks/${risk.id}`} title={risk.title} status={risk.status} />
        </li>
      ))}
    </ul>
  );
  const counts = SEVERITIES.map((s) => [open.filter((r) => r.severity === s).length, s] as const).filter(([n]) => n > 0).map(([n, s]) => `${n} ${s}`).join(", ");
  return (
    <div className="max-w-4xl space-y-12">
      <div>
      <Tabs label="Tasks and risks" items={[[`/w/${workspace.id}/tasks`, "Tasks"], [`/w/${workspace.id}/risks`, "Risks"]]} />
      <PageTitle title="Risks">
        {risks.length === 0
          ? "No risks have been recorded. Risks identified by the Critic appear here after you approve a plan."
          : open.length === 0 ? "No open risks. All risks have been resolved or accepted." : `Open risks: ${counts}. Mark a risk as resolved once you have addressed it.`}
      </PageTitle>
      </div>
      {risks.length > 0 && (
        <section aria-label="Risks">
          {open.length > 0 && <div className="border-t">{list(open)}</div>}
          {settled.length > 0 && <Disclosure summary={`Resolved or accepted (${settled.length})`} className="border-y">{list(settled)}</Disclosure>}
        </section>
      )}
      {assumptions.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Assumptions in your plan</h2>
          <p className="mt-1 text-muted-foreground">These statements have not been verified. When you confirm the facts, add them under Updates and documents.</p>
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
