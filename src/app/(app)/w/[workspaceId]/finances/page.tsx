import type { Metadata } from "next";
import { isValidObjectId } from "mongoose";
import Link from "next/link";
import { AskMore } from "@/components/ask-more";
import { Notice } from "@/components/notice";
import { PageTitle } from "@/components/page-title";
import { Button } from "@/components/ui/button";
import { openProposal } from "@/lib/conversations";
import { loadWorkspace } from "@/lib/load-workspace";
import { moneyToInput } from "@/lib/money";
import { sourceLinks } from "@/lib/source-links";
import { FinanceModel } from "@/models/finance";
import { type FinanceForm, FinanceEditor } from "./finance-editor";

export const metadata: Metadata = { title: "Finances" };

export default async function FinancesPage({ params, searchParams }: { params: Promise<{ workspaceId: string }>; searchParams: Promise<{ proposal?: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const current = await FinanceModel.findOne({ workspaceId: workspace._id }).lean();
  // Figures from a conversation, filled in here so that the founder can change them before saving.
  const { proposal = "" } = await searchParams;
  const proposed = isValidObjectId(proposal) ? await openProposal(workspace._id, proposal) : null;
  const saved = proposed ?? current;
  const initial: FinanceForm = saved
    ? {
        unitName: saved.unitName,
        price: moneyToInput(saved.priceCents),
        monthlyUnits: {
          conservative: String(saved.monthlyUnits.conservative),
          base: String(saved.monthlyUnits.base),
          optimistic: String(saved.monthlyUnits.optimistic),
        },
        costs: saved.costs.map(({ label, type, amountCents, basis, sourceRefs }) => ({ label, type, amount: moneyToInput(amountCents), basis, sourceRefs })),
      }
    : { unitName: "", price: "", monthlyUnits: { conservative: "", base: "", optimistic: "" }, costs: [] };
  return (
    <>
      <PageTitle title="Finances" action={current && <div className="flex flex-wrap items-center gap-5"><AskMore workspaceId={workspace.id} about="your finances" topic={{ kind: "finance", id: "", part: "" }} /><Button asChild variant="outline"><Link href={`/w/${workspace.id}/simulator`}>Simulate a change</Link></Button></div>}>
        {saved ? "Projections based on your prices, sales and costs." : "No figures have been added. Approve a plan to use the Financial Analyst's estimates, or enter your own."}
      </PageTitle>
      {proposed && <div className="mb-8"><Notice tone="success">These are the proposed figures from your conversation. Change what you want below, then save. Your current figures stay as they are until you save.</Notice></div>}
      <FinanceEditor
        key={proposed ? proposal : "current"}
        workspaceId={workspace.id}
        currency={workspace.currency}
        budgetCents={workspace.budgetCents ?? null}
        initial={initial}
        sources={await sourceLinks(workspace._id)}
      />
    </>
  );
}
