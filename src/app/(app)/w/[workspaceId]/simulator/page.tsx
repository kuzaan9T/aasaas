import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/page-title";
import { Tabs } from "@/components/tabs";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format-date";
import { loadWorkspace } from "@/lib/load-workspace";
import { FinanceModel, toFinanceInputs } from "@/models/finance";
import { ScenarioModel } from "@/models/scenario";
import { Simulator } from "./simulator";

export const metadata: Metadata = { title: "Simulator" };

export default async function SimulatorPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const [saved, scenarios] = await Promise.all([
    FinanceModel.findOne({ workspaceId: workspace._id }),
    ScenarioModel.find({ workspaceId: workspace._id }).sort({ createdAt: -1 }).lean(),
  ]);
  const tabs = <Tabs label="Finances and simulator" items={[[`/w/${workspace.id}/finances`, "Finances"], [`/w/${workspace.id}/simulator`, "Simulator"]]} />;
  if (!saved) {
    return (
      <>
      {tabs}
      <PageTitle title="Simulator" action={<Button asChild><Link href={`/w/${workspace.id}/finances`}>Add your figures</Link></Button>}>
        The simulator needs your prices, sales and costs. Approve a plan to use the Financial Analyst&apos;s estimates, or enter your own.
      </PageTitle>
      </>
    );
  }
  const basedOn = saved.updatedAt.toISOString();
  return (
    <>
      {tabs}
      <PageTitle title="Simulator">Try another price, more sales or a new cost and see the result at once. Nothing changes in your business until you apply it.</PageTitle>
      <Simulator
        key={`${basedOn}${workspace.budgetCents}`}
        workspaceId={workspace.id}
        currency={workspace.currency}
        basedOn={basedOn}
        current={{ figures: toFinanceInputs(saved), budgetCents: workspace.budgetCents ?? null }}
        scenarios={scenarios.map(({ _id, name, figures, budgetCents, createdAt }) => ({ id: String(_id), name, figures, budgetCents, date: formatDate(createdAt) }))}
      />
    </>
  );
}
