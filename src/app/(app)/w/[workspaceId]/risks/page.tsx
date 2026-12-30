import type { Metadata } from "next";
import { AGENTS } from "@/agents/agents";
import { Claims } from "@/components/claims";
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
  return (
    <div className="max-w-3xl space-y-12">
      <section>
        <h2 className="text-lg font-semibold">Risks</h2>
        {risks.length === 0 ? (
          <p className="mt-2 text-muted-foreground">No risks yet. The Critic finds them while planning, and they appear here after you approve the plan.</p>
        ) : (
          <ul className="mt-3 divide-y rounded-md border bg-card">
            {risks.map((risk) => (
              <li key={risk.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="font-medium break-words">{risk.title}</p>
                  <p className={`text-sm ${risk.severity === "high" ? "font-medium text-destructive" : "text-muted-foreground"}`}>{risk.severity} risk</p>
                  <p className="mt-1 break-words">{risk.description}</p>
                  <p className="mt-1 break-words"><span className="font-medium">What to do:</span> {risk.mitigation}</p>
                </div>
                <RiskStatus url={`/api/v1/workspaces/${workspace.id}/risks/${risk.id}`} title={risk.title} status={risk.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
      {assumptions.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Assumptions in your plan</h2>
          <p className="mt-1 text-muted-foreground">Nobody has checked these yet. When you learn the truth, add it under New information.</p>
          {assumptions.map(({ agent, items }) => (
            <details key={agent} className="mt-4">
              <summary className="cursor-pointer font-semibold">
                {AGENTS[agent].report} <span className="text-sm font-normal text-muted-foreground">{items.length}</span>
              </summary>
              <Claims items={items} sources={sources} />
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
