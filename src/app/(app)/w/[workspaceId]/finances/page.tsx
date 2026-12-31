import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { loadWorkspace } from "@/lib/load-workspace";
import { moneyToInput } from "@/lib/money";
import { sourceLinks } from "@/lib/source-links";
import { FinanceModel } from "@/models/finance";
import { type FinanceForm, FinanceEditor } from "./finance-editor";

export const metadata: Metadata = { title: "Finances" };

export default async function FinancesPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const saved = await FinanceModel.findOne({ workspaceId: workspace._id }).lean();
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
      <PageTitle title="Finances">
        {saved ? "Projections based on your prices, sales and costs." : "No figures have been added. Approve a plan to use the Financial Analyst's estimates, or enter your own."}
      </PageTitle>
      <FinanceEditor
        workspaceId={workspace.id}
        currency={workspace.currency}
        budgetCents={workspace.budgetCents ?? null}
        initial={initial}
        sources={await sourceLinks(workspace._id)}
      />
    </>
  );
}
